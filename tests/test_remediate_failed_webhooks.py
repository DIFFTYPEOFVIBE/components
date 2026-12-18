from __future__ import annotations

from sqlalchemy import create_engine, text
from scripts.remediate_failed_webhooks import (
    preview_failed_webhooks,
    quarantine_failed_webhooks,
    remediate_failed_webhooks,
)


def test_preview_and_remediate_webhooks():
    engine = create_engine("sqlite:///:memory:")
    with engine.begin() as conn:
        conn.execute(
            text(
                """
                CREATE TABLE stripe_webhook_events (
                    event_id TEXT PRIMARY KEY,
                    event_type TEXT NOT NULL,
                    org_id TEXT,
                    status TEXT NOT NULL,
                    error_detail TEXT,
                    received_at TIMESTAMP,
                    processed_at TIMESTAMP
                )
                """
            )
        )
        conn.execute(
            text(
                """
                INSERT INTO stripe_webhook_events (event_id, event_type, org_id, status, error_detail, received_at)
                VALUES ('evt_fail_1', 'customer.subscription.updated', 'org_test', 'failed', 'Connection error', CURRENT_TIMESTAMP)
                """
            )
        )

    # Preview
    preview = preview_failed_webhooks(engine, hours=24)
    assert len(preview) == 1
    assert preview[0]["event_id"] == "evt_fail_1"

    # Remediate single event by ID
    deleted = remediate_failed_webhooks(engine, event_id="evt_fail_1")
    assert deleted == 1

    # Ensure empty
    assert len(preview_failed_webhooks(engine, hours=24)) == 0


def test_quarantine_failed_webhook():
    engine = create_engine("sqlite:///:memory:")
    with engine.begin() as conn:
        conn.execute(
            text(
                """
                CREATE TABLE stripe_webhook_events (
                    event_id TEXT PRIMARY KEY,
                    event_type TEXT NOT NULL,
                    org_id TEXT,
                    status TEXT NOT NULL,
                    error_detail TEXT,
                    received_at TIMESTAMP,
                    processed_at TIMESTAMP
                )
                """
            )
        )
        conn.execute(
            text(
                """
                INSERT INTO stripe_webhook_events (event_id, event_type, org_id, status, error_detail, received_at)
                VALUES ('evt_poison_1', 'customer.subscription.created', 'org_test', 'failed', 'Poison payload', CURRENT_TIMESTAMP)
                """
            )
        )

    # Quarantine specific event
    updated = quarantine_failed_webhooks(engine, event_id="evt_poison_1")
    assert updated == 1

    with engine.connect() as conn:
        row = conn.execute(
            text("SELECT status, error_detail, processed_at FROM stripe_webhook_events WHERE event_id = 'evt_poison_1'")
        ).mappings().first()
        assert row["status"] == "duplicate"
        assert "quarantined_manually" in row["error_detail"]
        assert row["processed_at"] is not None
def test_unlock_stale_webhook():
    from scripts.remediate_failed_webhooks import unlock_stale_webhook

    engine = create_engine("sqlite:///:memory:")
    with engine.begin() as conn:
        conn.execute(
            text(
                """
                CREATE TABLE stripe_webhook_events (
                    event_id TEXT PRIMARY KEY,
                    event_type TEXT NOT NULL,
                    org_id TEXT,
                    status TEXT NOT NULL,
                    error_detail TEXT,
                    received_at TIMESTAMP,
                    processed_at TIMESTAMP
                )
                """
            )
        )
        conn.execute(
            text(
                """
                INSERT INTO stripe_webhook_events (event_id, event_type, org_id, status, error_detail, received_at)
                VALUES ('evt_stale_1', 'customer.subscription.updated', 'org_test', 'ignored_stale', 'older event', CURRENT_TIMESTAMP)
                """
            )
        )

    # Unlock stale event
    unlocked = unlock_stale_webhook(engine, event_id="evt_stale_1")
    assert unlocked == 1

    with engine.connect() as conn:
        row = conn.execute(
            text("SELECT status, error_detail, processed_at FROM stripe_webhook_events WHERE event_id = 'evt_stale_1'")
        ).mappings().first()
        assert row["status"] == "failed"
        assert row["error_detail"] == "unlocked_for_manual_replay"
        assert row["processed_at"] is not None
def test_clear_superseded_webhook():
    from scripts.remediate_failed_webhooks import clear_superseded_webhook

    engine = create_engine("sqlite:///:memory:")
    with engine.begin() as conn:
        conn.execute(
            text(
                """
                CREATE TABLE stripe_webhook_events (
                    event_id TEXT PRIMARY KEY,
                    event_type TEXT NOT NULL,
                    org_id TEXT,
                    status TEXT NOT NULL,
                    error_detail TEXT,
                    received_at TIMESTAMP,
                    processed_at TIMESTAMP
                )
                """
            )
        )
        conn.execute(
            text(
                """
                INSERT INTO stripe_webhook_events (event_id, event_type, org_id, status, error_detail, received_at)
                VALUES ('evt_xxx', 'customer.subscription.updated', 'org_test', 'failed', 'network glitch', CURRENT_TIMESTAMP)
                """
            )
        )

    # Clear as superseded
    cleared = clear_superseded_webhook(engine, event_id="evt_xxx")
    assert cleared == 1

    with engine.connect() as conn:
        row = conn.execute(
            text("SELECT status, error_detail, processed_at FROM stripe_webhook_events WHERE event_id = 'evt_xxx'")
        ).mappings().first()
        assert row["status"] == "ignored_stale"
        assert "superseded by newer entitlement state" in row["error_detail"]
        assert row["processed_at"] is not None



def test_check_webhook_health():
    from scripts.remediate_failed_webhooks import check_webhook_health

    engine = create_engine("sqlite:///:memory:")
    with engine.begin() as conn:
        conn.execute(
            text(
                """
                CREATE TABLE stripe_webhook_events (
                    event_id TEXT PRIMARY KEY,
                    event_type TEXT NOT NULL,
                    org_id TEXT,
                    status TEXT NOT NULL,
                    error_detail TEXT,
                    received_at TIMESTAMP,
                    processed_at TIMESTAMP
                )
                """
            )
        )

    # Health check on clean database
    failed_count, sample_ids = check_webhook_health(engine, hours=1.0)
    assert failed_count == 0
    assert sample_ids == []

    # Insert a failed event
    with engine.begin() as conn:
        conn.execute(
            text(
                """
                INSERT INTO stripe_webhook_events (event_id, event_type, org_id, status, error_detail, received_at)
                VALUES ('evt_bad_1', 'customer.subscription.updated', 'org_test', 'failed', 'DB connection error', CURRENT_TIMESTAMP)
                """
            )
        )

    failed_count, sample_ids = check_webhook_health(engine, hours=1.0)
    assert failed_count == 1
    assert "evt_bad_1" in sample_ids

def test_get_webhook_metrics():
    from scripts.remediate_failed_webhooks import get_webhook_metrics

    engine = create_engine("sqlite:///:memory:")
    with engine.begin() as conn:
        conn.execute(
            text(
                """
                CREATE TABLE stripe_webhook_events (
                    event_id TEXT PRIMARY KEY,
                    event_type TEXT NOT NULL,
                    org_id TEXT,
                    status TEXT NOT NULL,
                    error_detail TEXT,
                    received_at TIMESTAMP,
                    processed_at TIMESTAMP
                )
                """
            )
        )

    # Empty metrics
    metrics = get_webhook_metrics(engine, hours=1.0)
    assert metrics["is_unhealthy"] == 0
    assert metrics["failed_last_1h"] == 0

    # Insert a failed event
    with engine.begin() as conn:
        conn.execute(
            text(
                """
                INSERT INTO stripe_webhook_events (event_id, event_type, org_id, status, error_detail, received_at)
                VALUES ('evt_fail_gauge', 'customer.subscription.updated', 'org_test', 'failed', 'Timeout', CURRENT_TIMESTAMP)
                """
            )
        )

    metrics = get_webhook_metrics(engine, hours=1.0)
    assert metrics["is_unhealthy"] == 1
    assert metrics["failed_last_1h"] == 1

def test_dispatch_health_alert(monkeypatch):
    from scripts.remediate_failed_webhooks import dispatch_health_alert

    posted_data = []

    class DummyResponse:
        status = 200

        def __enter__(self):
            return self

        def __exit__(self, *args):
            pass

    def dummy_urlopen(req, timeout):
        posted_data.append((req.full_url, req.data))
        return DummyResponse()

    import urllib.request
    monkeypatch.setattr(urllib.request, "urlopen", dummy_urlopen)

    failed_events = [
        {"event_id": "evt_alert_1", "org_id": "org_1", "event_type": "customer.subscription.created", "error_detail": "Boom"}
    ]

    # Test Block Kit format
    res = dispatch_health_alert("https://alert.webhook.test/sink", failed_events, hours=1.0, slack_format="blocks")
    assert res is True
    assert len(posted_data) == 1
    assert posted_data[0][0] == "https://alert.webhook.test/sink"

    import json
    parsed_blocks = json.loads(posted_data[0][1].decode("utf-8"))
    assert "blocks" in parsed_blocks
    assert parsed_blocks["blocks"][0]["type"] == "header"
    assert "STRIPE_WEBHOOK_HEALTH_FAIL" in parsed_blocks["text"]

    # Test Plain Text format
    res_text = dispatch_health_alert("https://alert.webhook.test/sink", failed_events, hours=1.0, slack_format="text")
    assert res_text is True
    assert len(posted_data) == 2
    parsed_text = json.loads(posted_data[1][1].decode("utf-8"))
    assert "text" in parsed_text
    assert "STRIPE_WEBHOOK_HEALTH_FAIL" in parsed_text["text"]
    assert "evt_alert_1" in parsed_text["text"]











def test_reconcile_org_entitlements():
    from scripts.remediate_failed_webhooks import reconcile_org_entitlements

    engine = create_engine("sqlite:///:memory:")
    with engine.begin() as conn:
        conn.execute(
            text(
                """
                CREATE TABLE stripe_webhook_events (
                    event_id TEXT PRIMARY KEY,
                    event_type TEXT NOT NULL,
                    org_id TEXT,
                    status TEXT NOT NULL,
                    event_created INTEGER,
                    error_detail TEXT,
                    received_at TIMESTAMP,
                    processed_at TIMESTAMP
                )
                """
            )
        )
        conn.execute(
            text(
                """
                CREATE TABLE org_entitlements (
                    org_id TEXT PRIMARY KEY,
                    plan_tier TEXT NOT NULL,
                    subscription_status TEXT NOT NULL,
                    last_event_created INTEGER,
                    last_event_id TEXT,
                    updated_at TIMESTAMP
                )
                """
            )
        )
        conn.execute(
            text(
                """
                INSERT INTO org_entitlements (org_id, plan_tier, subscription_status, last_event_created, last_event_id)
                VALUES ('org_lagging', 'starter', 'active', 1000, 'evt_old')
                """
            )
        )
        conn.execute(
            text(
                """
                INSERT INTO stripe_webhook_events (event_id, event_type, org_id, status, event_created, received_at, processed_at)
                VALUES
                    ('evt_1', 'customer.subscription.updated', 'org_lagging', 'processed', 1000, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
                    ('evt_2', 'customer.subscription.updated', 'org_lagging', 'processed', 2000, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                """
            )
        )

    reconciled = reconcile_org_entitlements(engine, org_id="org_lagging")
    assert len(reconciled) == 1
    assert reconciled[0]["org_id"] == "org_lagging"
    assert reconciled[0]["last_event_created"] == 2000
    assert reconciled[0]["last_event_id"] == "evt_2"

    with engine.connect() as conn:
        row = conn.execute(
            text("SELECT last_event_created, last_event_id FROM org_entitlements WHERE org_id = 'org_lagging'")
        ).mappings().first()
        assert row["last_event_created"] == 2000
        assert row["last_event_id"] == "evt_2"


def test_check_org_entitlement_sync():
    from scripts.remediate_failed_webhooks import check_org_entitlement_sync

    engine = create_engine("sqlite:///:memory:")
    with engine.begin() as conn:
        conn.execute(
            text(
                """
                CREATE TABLE stripe_webhook_events (
                    event_id TEXT PRIMARY KEY,
                    event_type TEXT NOT NULL,
                    org_id TEXT,
                    status TEXT NOT NULL,
                    event_created INTEGER,
                    error_detail TEXT,
                    received_at TIMESTAMP,
                    processed_at TIMESTAMP
                )
                """
            )
        )
        conn.execute(
            text(
                """
                CREATE TABLE org_entitlements (
                    org_id TEXT PRIMARY KEY,
                    plan_tier TEXT NOT NULL,
                    subscription_status TEXT NOT NULL,
                    last_event_created INTEGER,
                    last_event_id TEXT,
                    updated_at TIMESTAMP
                )
                """
            )
        )
        conn.execute(
            text(
                """
                INSERT INTO org_entitlements (org_id, plan_tier, subscription_status, last_event_created, last_event_id)
                VALUES ('org_check_sync', 'growth', 'active', 1000, 'evt_old');
                """
            )
        )

    # 1. No processed webhooks yet -> synchronized
    sync1 = check_org_entitlement_sync(engine, org_id="org_check_sync")
    assert sync1 is not None
    assert sync1["is_synchronized"] is True
    assert sync1["lag"] == 0

    # 2. Processed webhook with newer event_created (2500 > 1000) -> lagging
    with engine.begin() as conn:
        conn.execute(
            text(
                """
                INSERT INTO stripe_webhook_events (event_id, event_type, org_id, status, event_created, received_at, processed_at)
                VALUES ('evt_newer_2500', 'customer.subscription.updated', 'org_check_sync', 'processed', 2500, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                """
            )
        )

    sync2 = check_org_entitlement_sync(engine, org_id="org_check_sync")
    assert sync2 is not None
    assert sync2["is_synchronized"] is False
    assert sync2["lag"] == 1500
    assert sync2["max_processed_event_created"] == 2500


def test_find_lagging_organizations():
    from scripts.remediate_failed_webhooks import find_lagging_organizations

    engine = create_engine("sqlite:///:memory:")
    with engine.begin() as conn:
        conn.execute(
            text(
                """
                CREATE TABLE stripe_webhook_events (
                    event_id TEXT PRIMARY KEY,
                    event_type TEXT NOT NULL,
                    org_id TEXT,
                    status TEXT NOT NULL,
                    event_created INTEGER,
                    error_detail TEXT,
                    received_at TIMESTAMP,
                    processed_at TIMESTAMP
                )
                """
            )
        )
        conn.execute(
            text(
                """
                CREATE TABLE org_entitlements (
                    org_id TEXT PRIMARY KEY,
                    plan_tier TEXT NOT NULL,
                    subscription_status TEXT NOT NULL,
                    last_event_created INTEGER,
                    last_event_id TEXT,
                    updated_at TIMESTAMP
                )
                """
            )
        )
        conn.execute(
            text(
                """
                INSERT INTO org_entitlements (org_id, plan_tier, subscription_status, last_event_created, last_event_id)
                VALUES
                    ('org_in_sync', 'starter', 'active', 2000, 'evt_sync_2'),
                    ('org_lagging', 'growth', 'active', 1000, 'evt_old_1')
                """
            )
        )
        conn.execute(
            text(
                """
                INSERT INTO stripe_webhook_events (event_id, event_type, org_id, status, event_created, received_at, processed_at)
                VALUES
                    ('evt_sync_1', 'customer.subscription.updated', 'org_in_sync', 'processed', 1000, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
                    ('evt_sync_2', 'customer.subscription.updated', 'org_in_sync', 'processed', 2000, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
                    ('evt_lag_1', 'customer.subscription.updated', 'org_lagging', 'processed', 3000, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                """
            )
        )

    lagging = find_lagging_organizations(engine)
    assert len(lagging) == 1
    assert lagging[0]["org_id"] == "org_lagging"
    assert lagging[0]["lag_seconds"] == 2000
    assert lagging[0]["latest_processed_event_created"] == 3000
    assert lagging[0]["latest_processed_event_id"] == "evt_lag_1"
def test_find_active_tenant_failures():
    from scripts.remediate_failed_webhooks import find_active_tenant_failures

    engine = create_engine("sqlite:///:memory:")
    with engine.begin() as conn:
        conn.execute(
            text(
                """
                CREATE TABLE stripe_webhook_events (
                    event_id TEXT PRIMARY KEY,
                    event_type TEXT NOT NULL,
                    org_id TEXT,
                    status TEXT NOT NULL,
                    event_created INTEGER,
                    error_detail TEXT,
                    received_at TIMESTAMP,
                    created_at TIMESTAMP,
                    processed_at TIMESTAMP
                )
                """
            )
        )
        conn.execute(
            text(
                """
                INSERT INTO stripe_webhook_events (event_id, event_type, org_id, status, event_created, error_detail, received_at, created_at, processed_at)
                VALUES
                    -- Active Org 1: Has processed event at 2000, and old failed event at 1000 (superseded)
                    ('evt_proc_1', 'customer.subscription.updated', 'org_active_1', 'processed', 2000, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
                    ('evt_fail_old', 'customer.subscription.updated', 'org_active_1', 'failed', 1000, 'Network timeout', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

                    -- Active Org 2: Has processed event at 1000, and head failure at 3000 (head_failure)
                    ('evt_proc_2', 'customer.subscription.updated', 'org_active_2', 'processed', 1000, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
                    ('evt_fail_head', 'customer.subscription.updated', 'org_active_2', 'failed', 3000, 'Deadlock', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

                    -- Inactive Org 3: Only has failed event (no processed events) -> should NOT appear
                    ('evt_fail_orphan', 'customer.subscription.created', 'org_orphan', 'failed', 500, 'Invalid customer', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
                """
            )
        )

    failures = find_active_tenant_failures(engine)
    assert len(failures) == 2

    # Should be sorted by event_created DESC: evt_fail_head (3000) first, then evt_fail_old (1000)
    assert failures[0]["event_id"] == "evt_fail_head"
    assert failures[0]["org_id"] == "org_active_2"
    assert failures[0]["triage_action"] == "head_failure"
    assert failures[0]["max_processed_event_created"] == 1000

    assert failures[1]["event_id"] == "evt_fail_old"
    assert failures[1]["org_id"] == "org_active_1"
    assert failures[1]["triage_action"] == "superseded"
    assert failures[1]["max_processed_event_created"] == 2000

def test_find_replay_candidates():
    from scripts.remediate_failed_webhooks import find_replay_candidates

    engine = create_engine("sqlite:///:memory:")
    with engine.begin() as conn:
        conn.execute(
            text(
                """
                CREATE TABLE org_entitlements (
                    org_id TEXT PRIMARY KEY,
                    plan_tier TEXT NOT NULL DEFAULT 'free',
                    subscription_status TEXT NOT NULL DEFAULT 'inactive',
                    last_event_created INTEGER NOT NULL DEFAULT 0,
                    last_event_id TEXT
                )
                """
            )
        )
        conn.execute(
            text(
                """
                CREATE TABLE stripe_webhook_events (
                    event_id TEXT PRIMARY KEY,
                    event_type TEXT NOT NULL,
                    org_id TEXT,
                    status TEXT NOT NULL,
                    event_created INTEGER,
                    error_detail TEXT,
                    created_at TIMESTAMP
                )
                """
            )
        )
        conn.execute(
            text(
                """
                INSERT INTO org_entitlements (org_id, last_event_created, last_event_id)
                VALUES
                    ('org_replay', 1000, 'evt_old'),
                    ('org_dup', 2000, 'evt_old_dup');
                """
            )
        )
        conn.execute(
            text(
                """
                INSERT INTO stripe_webhook_events (event_id, event_type, org_id, status, event_created, error_detail, created_at)
                VALUES
                    -- 1. replay_candidate: failed event with no newer processed event
                    ('evt_retry_me', 'customer.subscription.updated', 'org_replay', 'failed', 2000, 'Database deadlocked', CURRENT_TIMESTAMP),

                    -- 2. skip_superseded: failed event but newer processed event exists
                    ('evt_processed_newer', 'customer.subscription.updated', 'org_superseded', 'processed', 3000, NULL, CURRENT_TIMESTAMP),
                    ('evt_superseded_fail', 'customer.subscription.updated', 'org_superseded', 'failed', 1500, 'Timeout', CURRENT_TIMESTAMP),

                    -- 3. inspect_missing_org: duplicate event with NULL org_id
                    ('evt_missing_org', 'customer.subscription.created', NULL, 'duplicate', 1200, 'Unknown customer', CURRENT_TIMESTAMP),

                    -- 4. verify_prior_processed: duplicate event without newer or equal processed event
                    ('evt_dup_unverified', 'customer.subscription.deleted', 'org_dup', 'duplicate', 2500, 'Duplicate claim', CURRENT_TIMESTAMP);
                """
            )
        )

    candidates = find_replay_candidates(engine, hours=72)
    assert len(candidates) == 4

    by_id = {c["event_id"]: c for c in candidates}

    assert by_id["evt_retry_me"]["replay_action"] == "replay_candidate"
    assert by_id["evt_retry_me"]["current_entitlement_created"] == 1000

    assert by_id["evt_superseded_fail"]["replay_action"] == "skip_superseded"

    assert by_id["evt_missing_org"]["replay_action"] == "inspect_missing_org"
    assert by_id["evt_missing_org"]["org_id"] is None

    assert by_id["evt_dup_unverified"]["replay_action"] == "verify_prior_processed"




