#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL is required}"
: "${STRIPE_ALERT_WEBHOOK_URL:?STRIPE_ALERT_WEBHOOK_URL is required}"

SQL_FILE="${1:-scripts/check_stripe_webhook_health.sql}"
TIMEOUT_SEC="${STRIPE_ALERT_WEBHOOK_TIMEOUT:-10}"
SLACK_ALERT_FORMAT="${SLACK_ALERT_FORMAT:-blocks}" # blocks | text
ENABLE_DRIFT_WARN="${ENABLE_DRIFT_WARN:-1}"

if psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$SQL_FILE"; then
  # Non-blocking entitlement drift detection
  if [[ "$ENABLE_DRIFT_WARN" =~ ^(1|true|yes|on)$ ]]; then
    DRIFT_SQL="${DRIFT_SQL:-scripts/check_stripe_entitlement_drift.sql}"
    DRIFT_EXIT=0

    if [ -f "$DRIFT_SQL" ]; then
      set +e
      DRIFT_ROWS="$(
        psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -At -F $'\t' -f "$DRIFT_SQL" 2>&1
      )"
      DRIFT_EXIT=$?
      set -e

      if [ "$DRIFT_EXIT" -ne 0 ]; then
        echo "WARN: entitlement drift query failed (non-blocking): $DRIFT_ROWS" >&2
      elif [ -n "$DRIFT_ROWS" ]; then
        DRIFT_COUNT="$(printf '%s\n' "$DRIFT_ROWS" | wc -l | tr -d ' ')"
        echo "WARN: detected ${DRIFT_COUNT} org_entitlements drift row(s) (non-blocking)" >&2

        if [ -n "${STRIPE_ALERT_WEBHOOK_URL:-}" ]; then
          DRIFT_SUMMARY="$(printf '%s\n' "$DRIFT_ROWS" | awk -F'\t' '{printf "• %s (lag %ss, latest %s)\n", $1, $4, $5}' | head -c 1500)"
          DRIFT_PAYLOAD="$(
            python3 - "$DRIFT_COUNT" "$DRIFT_SUMMARY" <<'PY'
import json, sys
count, summary = sys.argv[1:]
payload = {
    "blocks": [
        {
            "type": "section",
            "text": {
                "type": "mrkdwn",
                "text": f":warning: *Stripe Entitlement Drift Warning (non-blocking)* — {count} org(s) lagging `stripe_webhook_events`\n```{summary}```"
            }
        }
    ]
}
print(json.dumps(payload))
PY
          )"
          curl -fsS -m "$TIMEOUT_SEC" -X POST -H "Content-Type: application/json" -d "$DRIFT_PAYLOAD" "$STRIPE_ALERT_WEBHOOK_URL" >/dev/null || true
        fi
      fi
    fi
  fi

  exit 0
fi

PAYLOAD_JSON="$(
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -At -F $'\t' -c "
    SELECT event_id, COALESCE(org_id, ''), event_type, COALESCE(error_detail, '')
    FROM stripe_webhook_events
    WHERE status = 'failed'
      AND received_at >= NOW() - INTERVAL '1 hour'
    ORDER BY received_at DESC
    LIMIT 25;
  " | python3 -c '
import json, os, sys

fmt = os.environ.get("SLACK_ALERT_FORMAT", "blocks").strip().lower()
repo = os.environ.get("GITHUB_REPOSITORY", "")
run_id = os.environ.get("GITHUB_RUN_ID", "")
server_url = os.environ.get("GITHUB_SERVER_URL", "https://github.com")
run_url = f"{server_url}/{repo}/actions/runs/{run_id}" if (repo and run_id) else ""

rows = []
for line in sys.stdin:
    line = line.rstrip("\r\n")
    if not line:
        continue
    parts = line.split("\t", 3)
    rows.append({
        "event_id": parts[0],
        "org_id": parts[1] if len(parts) > 1 else "",
        "event_type": parts[2] if len(parts) > 2 else "",
        "error_detail": parts[3] if len(parts) > 3 else "",
    })

count = len(rows)
event_ids_inline = ", ".join("`" + r["event_id"] + "`" for r in rows) if rows else "_none_"
summary_text = f":rotating_light: *STRIPE_WEBHOOK_HEALTH_FAIL* — {count} failed event(s) in the last 1h"

if fmt == "text":
    lines = [
        f"STRIPE_WEBHOOK_HEALTH_FAIL (1h, count={count})",
        "event_ids: " + (", ".join(r["event_id"] for r in rows) if rows else "none"),
    ]
    for r in rows[:10]:
        lines.append("- " + r["event_id"] + " | org=" + (r["org_id"] or "-") + " | " + r["event_type"] + " | " + (r["error_detail"] or "no detail"))
    if run_url:
        lines.append(f"run: {run_url}")
    payload = {"text": "\n".join(lines)}
else:
    detail_lines = [
        "• `" + r["event_id"] + "` — `" + r["event_type"] + "` (org: `" + (r["org_id"] or "-") + "`)"
        + (" — " + r["error_detail"][:120] if r["error_detail"] else "")
        for r in rows[:10]
    ]
    blocks = [
        {
            "type": "header",
            "text": {"type": "plain_text", "text": "Stripe Webhook Health Alert (1h)", "emoji": True},
        },
        {
            "type": "section",
            "text": {
                "type": "mrkdwn",
                "text": f"{summary_text}\n*Failed IDs:* {event_ids_inline}",
            },
        },
    ]
    if detail_lines:
        blocks.append({
            "type": "section",
            "text": {"type": "mrkdwn", "text": "\n".join(detail_lines)},
        })
    context_elements = [{"type": "mrkdwn", "text": "Table: `stripe_webhook_events` (status = \"failed\")"}]
    if run_url:
        context_elements.append({"type": "mrkdwn", "text": f"<{run_url}|View CI Run>"})
    blocks.append({"type": "context", "elements": context_elements})
    payload = {"text": summary_text, "blocks": blocks}

print(json.dumps(payload))
'
)"

curl -fsS -m "$TIMEOUT_SEC" \
  -X POST \
  -H "Content-Type: application/json" \
  -d "$PAYLOAD_JSON" \
  "$STRIPE_ALERT_WEBHOOK_URL" >/dev/null

exit 1

