#!/usr/bin/env bash
set -euo pipefail

: "${API_BASE_URL:?Set API_BASE_URL (e.g. https://staging-api.example.com)}"
: "${UNENTITLED_TOKEN:?Set UNENTITLED_TOKEN for a 403 test org}"
: "${QUOTA_EXCEEDED_TOKEN:?Set QUOTA_EXCEEDED_TOKEN for a 402 test org}"
: "${BILLING_TOKEN:?Set BILLING_TOKEN for Checkout/Portal session creation}"

GATED_ENDPOINT="${GATED_ENDPOINT:-/api/compliance/check}"
CHECKOUT_ENDPOINT="${CHECKOUT_ENDPOINT:-/api/billing/checkout-session}"
PORTAL_ENDPOINT="${PORTAL_ENDPOINT:-/api/billing/portal-session}"
CHECKOUT_BODY="${CHECKOUT_BODY:-{\"plan_tier\":\"pro\"}}"

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

check_json_contract() {
  local label="$1"
  local expected_status="$2"
  local expected_code="$3"
  local body_file="$4"
  local actual_status="$5"

  if [ "$actual_status" -ne "$expected_status" ]; then
    echo "FAIL [$label]: expected HTTP $expected_status, got $actual_status" >&2
    cat "$body_file" >&2
    exit 1
  fi

  python3 - "$label" "$expected_status" "$expected_code" "$body_file" <<'PY'
import json, sys
label, expected_status, expected_code, path = sys.argv[1:]
with open(path, encoding="utf-8") as f:
    data = json.load(f)
detail = data.get("detail", data)
code = detail.get("code") if isinstance(detail, dict) else None
assert code == expected_code, f"{label}: expected code={expected_code!r}, got {code!r} in {data}"
print(f"PASS [{label}]: HTTP {expected_status} with code={code}")
PY
}

# 1. 403 entitlement_required gate
BODY_403="$TMP_DIR/403.json"
STATUS_403="$(
  curl -sS -o "$BODY_403" -w "%{http_code}" \
    -X POST "${API_BASE_URL}${GATED_ENDPOINT}" \
    -H "Authorization: Bearer ${UNENTITLED_TOKEN}" \
    -H "Content-Type: application/json" \
    -d '{"jurisdiction":"IN"}'
)"
check_json_contract "entitlement_gate_403" 403 "entitlement_required" "$BODY_403" "$STATUS_403"

# 2. 402 quota_exceeded gate
BODY_402="$TMP_DIR/402.json"
STATUS_402="$(
  curl -sS -o "$BODY_402" -w "%{http_code}" \
    -X POST "${API_BASE_URL}${GATED_ENDPOINT}" \
    -H "Authorization: Bearer ${QUOTA_EXCEEDED_TOKEN}" \
    -H "Content-Type: application/json" \
    -d '{"jurisdiction":"IN"}'
)"
check_json_contract "entitlement_gate_402" 402 "quota_exceeded" "$BODY_402" "$STATUS_402"

# 3. Checkout Session URL
BODY_CHK="$TMP_DIR/checkout.json"
STATUS_CHK="$(
  curl -sS -o "$BODY_CHK" -w "%{http_code}" \
    -X POST "${API_BASE_URL}${CHECKOUT_ENDPOINT}" \
    -H "Authorization: Bearer ${BILLING_TOKEN}" \
    -H "Content-Type: application/json" \
    -d "$CHECKOUT_BODY"
)"
if [ "$STATUS_CHK" -lt 200 ] || [ "$STATUS_CHK" -ge 300 ]; then
  echo "FAIL [checkout_session]: expected 2xx, got $STATUS_CHK" >&2
  cat "$BODY_CHK" >&2
  exit 1
fi
python3 - "$BODY_CHK" <<'PY'
import json, sys
with open(sys.argv[1], encoding="utf-8") as f:
    data = json.load(f)
url = data.get("url") or data.get("checkout_url") or ""
assert url.startswith("https://checkout.stripe.com/"), f"unexpected checkout url: {url!r}"
print(f"PASS [checkout_session]: {url}")
PY

# 4. Billing Portal Session URL
BODY_PORTAL="$TMP_DIR/portal.json"
STATUS_PORTAL="$(
  curl -sS -o "$BODY_PORTAL" -w "%{http_code}" \
    -X POST "${API_BASE_URL}${PORTAL_ENDPOINT}" \
    -H "Authorization: Bearer ${BILLING_TOKEN}" \
    -H "Content-Type: application/json"
)"
if [ "$STATUS_PORTAL" -lt 200 ] || [ "$STATUS_PORTAL" -ge 300 ]; then
  echo "FAIL [portal_session]: expected 2xx, got $STATUS_PORTAL" >&2
  cat "$BODY_PORTAL" >&2
  exit 1
fi
python3 - "$BODY_PORTAL" <<'PY'
import json, sys
with open(sys.argv[1], encoding="utf-8") as f:
    data = json.load(f)
url = data.get("url") or data.get("portal_url") or ""
assert url.startswith("https://billing.stripe.com/"), f"unexpected portal url: {url!r}"
print(f"PASS [portal_session]: {url}")
PY

echo "ALL SMOKE CHECKS PASSED"
