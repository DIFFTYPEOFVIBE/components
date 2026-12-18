import calendar
from datetime import datetime, date, timedelta, timezone
import stripe
from worker import celery_app, supabase, evaluate_tenant_customers

# Compatibility shim for StripeObject.get in stripe-python >= 8.0
if not hasattr(stripe.StripeObject, "get"):
    def _stripe_get(self, k, default=None):
        try:
            return self[k]
        except (KeyError, AttributeError):
            return default
    stripe.StripeObject.get = _stripe_get


def normalize_subscription_mrr(subscription: dict) -> float:
    """
    Converts Stripe subscription items (monthly, annual, weekly, multi-quantity)
    into a standardized monthly recurring revenue (MRR) figure.
    """
    total_mrr = 0.0
    items = subscription.get("items", {}).get("data", [])

    for item in items:
        price = item.get("price", {})
        unit_amount = (price.get("unit_amount") or 0) / 100.0  # Convert cents to dollars
        quantity = item.get("quantity") or 1
        recurring = price.get("recurring") or {}
        interval = recurring.get("interval", "month")
        interval_count = recurring.get("interval_count") or 1

        gross = unit_amount * quantity
        if interval == "year":
            total_mrr += gross / (12 * interval_count)
        elif interval == "month":
            total_mrr += gross / interval_count
        elif interval == "week":
            total_mrr += (gross * 52) / (12 * interval_count)
        elif interval == "day":
            total_mrr += (gross * 365) / (12 * interval_count)

    return round(total_mrr, 2)


def get_card_expiry_iso(payment_method_obj: dict | stripe.StripeObject | None) -> str | None:
    """Extracts the card expiration date (YYYY-MM-DD) from an expanded Stripe PaymentMethod."""
    if not payment_method_obj or not isinstance(payment_method_obj, (dict, stripe.StripeObject)):
        return None
    card = payment_method_obj.get("card")
    if not card:
        return None

    exp_month = card.get("exp_month")
    exp_year = card.get("exp_year")
    if not exp_month or not exp_year:
        return None
    last_day = calendar.monthrange(exp_year, exp_month)[1]
    return date(exp_year, exp_month, last_day).isoformat()



@celery_app.task(name="worker.backfill_stripe_tenant_data")
def backfill_stripe_tenant_data(tenant_id: str, stripe_account_id: str):
    """
    Pulls all active/past_due/trialing subscriptions, card expiration dates,
    and 90-day billing events for a newly connected Stripe account.
    """
    ninety_days_ago_ts = int((datetime.now(timezone.utc) - timedelta(days=90)).timestamp())

    # 1. Paginate through subscriptions with expanded customer & payment method objects
    subscriptions = stripe.Subscription.list(
        status="all",
        limit=100,
        expand=["data.customer", "data.default_payment_method"],
        stripe_account=stripe_account_id,
    )

    customer_records = []
    seen_customer_ids = set()

    for sub in subscriptions.auto_paging_iter():
        status = sub.get("status")
        if status not in ("active", "past_due", "trialing"):
            continue

        cus_obj = sub.get("customer")
        if not isinstance(cus_obj, (dict, stripe.StripeObject)) or cus_obj.get("deleted"):
            continue

        ext_cus_id = cus_obj["id"]
        if ext_cus_id in seen_customer_ids:
            continue
        seen_customer_ids.add(ext_cus_id)

        # Resolve card expiry from subscription payment method or customer default
        pm_obj = sub.get("default_payment_method")
        card_expiry = get_card_expiry_iso(pm_obj)

        # Fallback: check customer's invoice_settings.default_payment_method if needed
        if not card_expiry:
            default_pm_id = (
                cus_obj.get("invoice_settings", {}).get("default_payment_method")
            )
            if isinstance(default_pm_id, str):
                try:
                    pm = stripe.PaymentMethod.retrieve(
                        default_pm_id, stripe_account=stripe_account_id
                    )
                    card_expiry = get_card_expiry_iso(pm)
                except stripe.error.StripeError:
                    pass

        mrr = normalize_subscription_mrr(sub)
        seats_used = sum(
            item.get("quantity", 1) for item in sub.get("items", {}).get("data", [])
        )

        customer_records.append({
            "tenant_id": tenant_id,
            "external_customer_id": ext_cus_id,
            "email": cus_obj.get("email") or f"{ext_cus_id}@unknown.stripe",
            "mrr": mrr,
            "currency": sub.get("currency", "usd"),
            "status": status,
            "card_expires_at": card_expiry,
            "seats_used": max(seats_used, 1),
        })

    # Batch upsert customers into Supabase
    if customer_records:
        supabase.table("customers").upsert(
            customer_records,
            on_conflict="tenant_id,external_customer_id"
        ).execute()

    # 2. Fetch 90-day invoice history to capture past payment failures
    db_customers = (
        supabase.table("customers")
        .select("id, external_customer_id")
        .eq("tenant_id", tenant_id)
        .execute()
        .data
    )
    cus_id_map = {c["external_customer_id"]: c["id"] for c in db_customers}

    invoices = stripe.Invoice.list(
        created={"gte": ninety_days_ago_ts},
        limit=100,
        stripe_account=stripe_account_id,
    )

    billing_rows = []
    for inv in invoices.auto_paging_iter():
        ext_cus_id = inv.get("customer")
        internal_cus_id = cus_id_map.get(ext_cus_id)
        if not internal_cus_id:
            continue

        event_label = (
            "invoice.payment_failed"
            if inv.get("status") in ("open", "uncollectible") and inv.get("attempt_count", 0) > 0
            else f"invoice.{inv.get('status')}"
        )

        billing_rows.append({
            "tenant_id": tenant_id,
            "customer_id": internal_cus_id,
            "event_type": event_label,
            "payload": {"invoice_id": inv["id"], "amount_due": inv.get("amount_due")},
            "occurred_at": datetime.fromtimestamp(inv["created"], tz=timezone.utc).isoformat(),
        })

    if billing_rows:
        # Insert in chunks of 500 to stay well within PostgREST payload limits
        for i in range(0, len(billing_rows), 500):
            supabase.table("billing_events").insert(billing_rows[i : i + 500]).execute()

    # 3. Immediately run dual-signal evaluation so Day-1 At-Risk MRR appears right away
    evaluate_tenant_customers.delay(tenant_id)

    # 4. Dispatch Day-0 Churn Audit email to the founder via dedicated Resend
    try:
        from app.email_nurturing import send_day_0_audit_ready
        tenant_record = supabase.table("tenants").select("name").eq("id", tenant_id).maybe_single().execute()
        company_name = tenant_record.data.get("name") if tenant_record and tenant_record.data else "Your SaaS"
        
        failed_count = sum(1 for b in billing_rows if b.get("event_type") == "invoice.payment_failed")
        recoverable_sum = sum(
            (b.get("payload", {}).get("amount_due") or 0) / 100.0
            for b in billing_rows if b.get("event_type") == "invoice.payment_failed"
        )
        
        # Check tenant_members for founder email
        member = supabase.table("tenant_members").select("user_id").eq("tenant_id", tenant_id).limit(1).execute()
        if member and member.data:
            user_id = member.data[0].get("user_id")
            # Retrieve email if auth client allows
            user_res = supabase.auth.admin.get_user_by_id(user_id) if hasattr(supabase.auth, 'admin') else None
            if user_res and hasattr(user_res, 'user') and user_res.user and user_res.user.email:
                send_day_0_audit_ready(user_res.user.email, company_name, recoverable_sum, failed_count)
    except Exception as e:
        # Non-blocking: log notice without interrupting backfill
        pass

