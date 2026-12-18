from __future__ import annotations

import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.models import Base, OrgEntitlement, OrgUsageCounter, StripeWebhookEvent


def test_models_ddl_and_crud():
    engine = create_engine(
        "sqlite:///:memory:",
        execution_options={"compiled_cache": None},
    )
    Base.metadata.create_all(engine)

    with Session(engine) as session:
        # Create OrgEntitlement
        ent = OrgEntitlement(
            org_id="org_test_models",
            plan_tier="growth",
            subscription_status="active",
            stripe_customer_id="cus_123",
            stripe_subscription_id="sub_123",
            max_monitored_jurisdictions=10,
            monthly_rule_checks=1000,
            last_event_created=1700000000,
            last_event_id="evt_init",
        )
        session.add(ent)

        # Create StripeWebhookEvent
        evt = StripeWebhookEvent(
            event_id="evt_test_model_1",
            event_type="customer.subscription.updated",
            event_created=1700000000,
            org_id="org_test_models",
            stripe_object_id="sub_123",
            status="processed",
        )
        session.add(evt)

        # Create OrgUsageCounter
        counter = OrgUsageCounter(
            org_id="org_test_models",
            period_key="2026-12",
            metric="monthly_rule_checks",
            used_count=42,
        )
        session.add(counter)
        session.commit()

        # Query back
        q_ent = session.scalar(select(OrgEntitlement).where(OrgEntitlement.org_id == "org_test_models"))
        assert q_ent is not None
        assert q_ent.plan_tier == "growth"
        assert q_ent.max_monitored_jurisdictions == 10
        assert q_ent.last_event_created == 1700000000

        q_evt = session.scalar(select(StripeWebhookEvent).where(StripeWebhookEvent.event_id == "evt_test_model_1"))
        assert q_evt is not None
        assert q_evt.event_type == "customer.subscription.updated"
        assert q_evt.status == "processed"
        assert q_evt.created_at is not None
        assert q_evt.received_at is not None

        q_counter = session.scalar(
            select(OrgUsageCounter).where(
                OrgUsageCounter.org_id == "org_test_models",
                OrgUsageCounter.period_key == "2026-12",
                OrgUsageCounter.metric == "monthly_rule_checks",
            )
        )
        assert q_counter is not None
        assert q_counter.used_count == 42
    engine.dispose()

