#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SCRIPT="$REPO_ROOT/scripts/alert_stripe_webhook_health.sh"

if [ ! -f "$SCRIPT" ]; then
  echo "FAIL: missing $SCRIPT" >&2
  exit 1
fi

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

# 1. Stub psql so health check fails (exit 1) and query returns tab-separated rows
FAKE_BIN="$TMP_DIR/bin"
mkdir -p "$FAKE_BIN"
cat >"$FAKE_BIN/psql" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail

if [[ "$*" == *"check_stripe_entitlement_drift.sql"* ]]; then
  printf '%s\n' "${FAKE_DRIFT_ROWS:-}"
  exit "${FAKE_DRIFT_EXIT:-0}"
fi

if [[ "$*" == *" -f "* ]]; then
  exit "${FAKE_PSQL_HEALTH_EXIT:-1}"
fi

printf '%s\n' "${FAKE_PSQL_ROWS:-}"
EOF
chmod +x "$FAKE_BIN/psql"

# 2. Ephemeral local HTTP server to capture POST requests
CAPTURED_FILE="$TMP_DIR/captured.json"
SERVER_LOG="$TMP_DIR/server.log"
PORT_FILE="$TMP_DIR/port.txt"

python3 - "$CAPTURED_FILE" "$PORT_FILE" >"$SERVER_LOG" 2>&1 <<'PY' &
import http.server
import json
import sys
import threading

captured_path, port_path = sys.argv[1], sys.argv[2]
lock = threading.Lock()

class Handler(http.server.BaseHTTPRequestHandler):
    def do_POST(self):
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length).decode("utf-8")
        record = {
            "path": self.path,
            "content_type": self.headers.get("Content-Type", ""),
            "body": json.loads(raw),
        }
        with lock:
            with open(captured_path, "a", encoding="utf-8") as f:
                f.write(json.dumps(record) + "\n")
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"ok")

    def log_message(self, format, *args):
        pass

server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
with open(port_path, "w", encoding="utf-8") as f:
    f.write(str(server.server_address[1]))
server.serve_forever()
PY
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null || true; rm -rf "$TMP_DIR"' EXIT

for _ in $(seq 1 50); do
  [ -s "$PORT_FILE" ] && break
  sleep 0.05
done
PORT="$(cat "$PORT_FILE")"
WEBHOOK_URL="http://127.0.0.1:${PORT}/webhook"

SAMPLE_ROWS=$'evt_fail_001\torg_acme\tcustomer.subscription.updated\tdb timeout\nevt_fail_002\torg_beta\tinvoice.payment_failed\t'

run_expect_fail() {
  local fmt="$1"
  set +e
  PATH="$FAKE_BIN:$PATH" \
  DATABASE_URL="postgresql://stub:stub@localhost:5432/stub" \
  STRIPE_ALERT_WEBHOOK_URL="$WEBHOOK_URL" \
  FAKE_PSQL_HEALTH_EXIT="1" \
  FAKE_PSQL_ROWS="$SAMPLE_ROWS" \
  SLACK_ALERT_FORMAT="$fmt" \
  GITHUB_REPOSITORY="acme/billing" \
  GITHUB_RUN_ID="98765" \
    bash "$SCRIPT" "$TMP_DIR/health.sql"
  local rc=$?
  set -e
  if [ "$rc" -ne 1 ]; then
    echo "FAIL ($fmt): expected exit code 1, got $rc" >&2
    exit 1
  fi
}

# Case A: Slack Block Kit payload
: >"$CAPTURED_FILE"
run_expect_fail "blocks"

python3 - "$CAPTURED_FILE" <<'PY'
import json, sys

with open(sys.argv[1], encoding="utf-8") as f:
    records = [json.loads(line) for line in f if line.strip()]

assert len(records) == 1, f"expected 1 POST, got {len(records)}"
rec = records[0]
assert rec["content_type"].startswith("application/json")
body = rec["body"]
assert "blocks" in body and isinstance(body["blocks"], list)
assert "evt_fail_001" in body["text"] or any(
    "evt_fail_001" in json.dumps(b) for b in body["blocks"]
)
serialized = json.dumps(body)
assert "evt_fail_001" in serialized
assert "evt_fail_002" in serialized
assert "https://github.com/acme/billing/actions/runs/98765" in serialized
PY
echo "PASS: blocks payload"

# Case B: Slack plain-text payload
: >"$CAPTURED_FILE"
run_expect_fail "text"

python3 - "$CAPTURED_FILE" <<'PY'
import json, sys

with open(sys.argv[1], encoding="utf-8") as f:
    records = [json.loads(line) for line in f if line.strip()]

assert len(records) == 1, f"expected 1 POST, got {len(records)}"
body = records[0]["body"]
assert "blocks" not in body, "text mode should not include blocks"
assert "STRIPE_WEBHOOK_HEALTH_FAIL" in body["text"]
assert "evt_fail_001" in body["text"]
assert "evt_fail_002" in body["text"]
PY
echo "PASS: text payload"

# Case C: Healthy check exits 0 and posts nothing
: >"$CAPTURED_FILE"
PATH="$FAKE_BIN:$PATH" \
DATABASE_URL="postgresql://stub:stub@localhost:5432/stub" \
STRIPE_ALERT_WEBHOOK_URL="$WEBHOOK_URL" \
FAKE_PSQL_HEALTH_EXIT="0" \
  bash "$SCRIPT" "$TMP_DIR/health.sql"

if [ -s "$CAPTURED_FILE" ]; then
  echo "FAIL (healthy): expected no webhook POST" >&2
  exit 1
fi
echo "PASS: healthy no-op"

# Case D: Non-blocking entitlement drift warning posts warning and exits 0
: >"$CAPTURED_FILE"
DRIFT_SAMPLE=$'org_drift_1\t1000\t2500\t1500\tevt_drift_123'

PATH="$FAKE_BIN:$PATH" \
DATABASE_URL="postgresql://stub:stub@localhost:5432/stub" \
STRIPE_ALERT_WEBHOOK_URL="$WEBHOOK_URL" \
FAKE_PSQL_HEALTH_EXIT="0" \
FAKE_DRIFT_ROWS="$DRIFT_SAMPLE" \
  bash "$SCRIPT" "$TMP_DIR/health.sql"

python3 - "$CAPTURED_FILE" <<'PY'
import json, sys

with open(sys.argv[1], encoding="utf-8") as f:
    records = [json.loads(line) for line in f if line.strip()]

assert len(records) == 1, f"expected 1 POST, got {len(records)}"
body = records[0]["body"]
assert "blocks" in body
serialized = json.dumps(body)
assert "Stripe Entitlement Drift Warning" in serialized
assert "org_drift_1" in serialized
assert "1500" in serialized
assert "evt_drift_123" in serialized
PY
echo "PASS: non-blocking drift alert"

# Case E: Drift query error stays non-blocking and exits 0
: >"$CAPTURED_FILE"
STDERR_DRIFT_FAIL="$TMP_DIR/stderr_drift_fail.log"

PATH="$FAKE_BIN:$PATH" \
DATABASE_URL="postgresql://stub:stub@localhost:5432/stub" \
STRIPE_ALERT_WEBHOOK_URL="$WEBHOOK_URL" \
FAKE_PSQL_HEALTH_EXIT="0" \
FAKE_DRIFT_EXIT="2" \
FAKE_DRIFT_ROWS="simulated drift query failure" \
  bash "$SCRIPT" "$TMP_DIR/health.sql" 2>"$STDERR_DRIFT_FAIL"

if [ -s "$CAPTURED_FILE" ]; then
  echo "FAIL (drift error): expected no webhook POST on query failure" >&2
  exit 1
fi
grep -q "entitlement drift query failed (non-blocking)" "$STDERR_DRIFT_FAIL"
echo "PASS: drift SQL error stays non-blocking and exits 0"

# Case F: ENABLE_DRIFT_WARN=0 suppresses drift Slack warning while exiting 0
: >"$CAPTURED_FILE"
DRIFT_SAMPLE=$'org_drift_1\t1000\t2500\t1500\tevt_drift_123'
STDERR_DRIFT_DISABLED="$TMP_DIR/stderr_drift_disabled.log"

PATH="$FAKE_BIN:$PATH" \
DATABASE_URL="postgresql://stub:stub@localhost:5432/stub" \
STRIPE_ALERT_WEBHOOK_URL="$WEBHOOK_URL" \
FAKE_PSQL_HEALTH_EXIT="0" \
FAKE_DRIFT_ROWS="$DRIFT_SAMPLE" \
ENABLE_DRIFT_WARN="0" \
  bash "$SCRIPT" "$TMP_DIR/health.sql" 2>"$STDERR_DRIFT_DISABLED"

if [ -s "$CAPTURED_FILE" ]; then
  echo "FAIL: expected no Slack payload when ENABLE_DRIFT_WARN=0" >&2
  exit 1
fi
if grep -q "drift" "$STDERR_DRIFT_DISABLED"; then
  echo "FAIL: expected no drift warning on stderr when ENABLE_DRIFT_WARN=0" >&2
  exit 1
fi
echo "PASS: ENABLE_DRIFT_WARN=0 suppresses drift warning and exits 0"



