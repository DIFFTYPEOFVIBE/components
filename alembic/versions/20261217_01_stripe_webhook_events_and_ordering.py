"""Add stripe_webhook_events ledger and org_entitlements ordering guard.

Revision ID: 20261217_01
Revises:
Create Date: 2026-12-17 19:29:00.000000
"""

from __future__ import annotations

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "20261217_01"
down_revision: str | None = None  # Set to your current head revision ID
branch_labels: str | tuple[str, ...] | None = None
depends_on: str | tuple[str, ...] | None = None


def upgrade() -> None:
    # 1. Idempotency & audit ledger for Stripe webhook deliveries
    op.create_table(
        "stripe_webhook_events",
        sa.Column("event_id", sa.Text(), primary_key=True, nullable=False),
        sa.Column("event_type", sa.Text(), nullable=False),
        sa.Column("event_created", sa.BigInteger(), nullable=False),
        sa.Column("org_id", sa.Text(), nullable=True),
        sa.Column("stripe_object_id", sa.Text(), nullable=True),
        sa.Column(
            "livemode",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
        sa.Column(
            "status",
            sa.Text(),
            nullable=False,
            server_default=sa.text("'processed'"),
        ),
        sa.Column("error_detail", sa.Text(), nullable=True),
        sa.Column(
            "received_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("NOW()"),
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("NOW()"),
        ),
        sa.Column(
            "processed_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("NOW()"),
        ),
        sa.CheckConstraint(
            "status IN ('processed', 'ignored_stale', 'duplicate', 'failed')",
            name="ck_stripe_webhook_events_status",
        ),
    )

    op.create_index(
        "idx_stripe_webhook_events_org_created",
        "stripe_webhook_events",
        ["org_id", sa.text("event_created DESC")],
        unique=False,
    )

    op.create_index(
        "idx_stripe_webhook_events_type_created",
        "stripe_webhook_events",
        ["event_type", sa.text("event_created DESC")],
        unique=False,
    )

    # Ensure base org_entitlements table exists before applying ordering guards
    from alembic import context
    conn = op.get_bind()
    is_offline = context.is_offline_mode() or conn.__class__.__name__ == "MockConnection"

    if is_offline:
        op.execute(
            """
            CREATE TABLE IF NOT EXISTS org_entitlements (
                org_id VARCHAR(64) PRIMARY KEY,
                stripe_customer_id VARCHAR(255),
                stripe_subscription_id VARCHAR(255),
                plan_tier VARCHAR(64) NOT NULL DEFAULT 'starter',
                subscription_status VARCHAR(64) NOT NULL DEFAULT 'active',
                max_monitored_jurisdictions INTEGER NOT NULL DEFAULT 5,
                monthly_rule_checks INTEGER NOT NULL DEFAULT 1000,
                current_period_end TIMESTAMPTZ,
                last_stripe_event_at TIMESTAMPTZ,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
            """
        )
    else:
        try:
            inspector = sa.inspect(conn)
            has_table = "org_entitlements" in inspector.get_table_names()
        except Exception:
            has_table = False

        if not has_table:
            op.create_table(
                "org_entitlements",
                sa.Column("org_id", sa.String(64), primary_key=True),
                sa.Column("stripe_customer_id", sa.String(255), nullable=True),
                sa.Column("stripe_subscription_id", sa.String(255), nullable=True),
                sa.Column("plan_tier", sa.String(64), nullable=False, server_default="starter"),
                sa.Column("subscription_status", sa.String(64), nullable=False, server_default="active"),
                sa.Column("max_monitored_jurisdictions", sa.Integer(), nullable=False, server_default="5"),
                sa.Column("monthly_rule_checks", sa.Integer(), nullable=False, server_default="1000"),
                sa.Column("current_period_end", sa.DateTime(timezone=True), nullable=True),
                sa.Column("last_stripe_event_at", sa.DateTime(timezone=True), nullable=True),
                sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("NOW()")),
            )

    # 2. Monotonic event-ordering guard on org_entitlements
    op.add_column(
        "org_entitlements",
        sa.Column(
            "last_event_created",
            sa.BigInteger(),
            nullable=False,
            server_default=sa.text("0"),
        ),
    )
    op.add_column(
        "org_entitlements",
        sa.Column("last_event_id", sa.Text(), nullable=True),
    )
    op.add_column(
        "org_entitlements",
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("NOW()"),
        ),
    )

    op.create_index(
        "idx_org_entitlements_stripe_subscription_id",
        "org_entitlements",
        ["stripe_subscription_id"],
        unique=False,
        postgresql_where=sa.text("stripe_subscription_id IS NOT NULL"),
    )


def downgrade() -> None:
    op.drop_index(
        "idx_org_entitlements_stripe_subscription_id",
        table_name="org_entitlements",
        postgresql_where=sa.text("stripe_subscription_id IS NOT NULL"),
    )

    op.drop_column("org_entitlements", "updated_at")
    op.drop_column("org_entitlements", "last_event_id")
    op.drop_column("org_entitlements", "last_event_created")

    op.drop_index(
        "idx_stripe_webhook_events_type_created",
        table_name="stripe_webhook_events",
    )
    op.drop_index(
        "idx_stripe_webhook_events_org_created",
        table_name="stripe_webhook_events",
    )
    op.drop_table("stripe_webhook_events")
