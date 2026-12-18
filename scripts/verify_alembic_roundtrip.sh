#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL is required}"

REV="${1:-20261217_01}"

# Resolve parent revision of 20261217_01 so downgrade returns to the exact prior state
PARENT_REV="$(
  alembic history --indicate-current 2>/dev/null || alembic heads >/dev/null
  python3 - "$REV" <<'PY'
import re, subprocess, sys
rev = sys.argv[1]
out = subprocess.check_output(["alembic", "history", "--verbose"], text=True)
pattern = re.compile(rf"Rev:\s*{re.escape(rev)}\b.*?Parent:\s*([A-Za-z0-9_]+|<base>)", re.S)
m = pattern.search(out)
if not m:
    sys.exit(f"Could not resolve parent revision for {rev}")
parent = m.group(1)
print("base" if parent == "<base>" else parent)
PY
)"

echo "1. Upgrading to head..."
alembic upgrade head

echo "2. Verifying ledger table and org_entitlements guard columns exist..."
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -At -c "
  SELECT to_regclass('public.stripe_webhook_events') IS NOT NULL
     AND EXISTS (
       SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = 'org_entitlements'
         AND column_name = 'last_event_created'
     );
" | grep -qx "t"

echo "3. Downgrading ${REV} to parent (${PARENT_REV})..."
alembic downgrade "$PARENT_REV"

echo "4. Verifying ledger table and org_entitlements guard columns are removed..."
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -At -c "
  SELECT to_regclass('public.stripe_webhook_events') IS NULL
     AND NOT EXISTS (
       SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = 'org_entitlements'
         AND column_name = 'last_event_created'
     );
" | grep -qx "t"

echo "5. Re-upgrading to head..."
alembic upgrade head

echo "6. Verifying post-round-trip schema parity..."
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -At -c "
  SELECT to_regclass('public.stripe_webhook_events') IS NOT NULL
     AND EXISTS (
       SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = 'org_entitlements'
         AND column_name = 'last_event_created'
     );
" | grep -qx "t"

echo "PASS: Alembic round-trip verified for ${REV} (parent: ${PARENT_REV})"
