# GlobalTaxNexus (GlobalTaxNexus.com)

Autonomous Multi-Jurisdiction Economic Nexus, VAT & Cross-Border Tax Compliance Monitoring, Idempotent Webhook Ledger, and SaaS Subscription Entitlement Gating.

---

## 📁 Project Structure

```
components/
├── app/
│   ├── dependencies/stripe_entitlements.py  # 402/403 entitlement gates & quota enforcement
│   ├── models/stripe_billing.py             # SQLAlchemy 2.0 ORM models (StripeWebhookEvent, OrgEntitlement, OrgUsageCounter)
│   ├── routers/stripe_webhooks.py           # STRIPE_WEBHOOKS_PAUSED kill-switch + monotonic ingestion
│   ├── routers/stripe_billing.py            # Checkout & Customer Portal session dispatchers
│   ├── services/stripe_webhook_ledger.py    # ON CONFLICT deduplication & monotonic ordering guards
│   └── main.py                              # FastAPI application entrypoint & middleware
├── compliance/                              # Next.js statutory compliance calculators & gate modals
├── docs/                                    # Canonical runbooks & 24h rollout retrospectives
├── lib/                                     # Entitlement parsing utilities & schema.org JSON-LD
├── scripts/                                 # Canary assertions, drift probes, and triage CLI
├── settings/billing/page.tsx                # Organization billing & quota meters dashboard
├── supabase/migrations/                     # Supabase SQL migrations
├── tests/                                   # Pytest & bash canary test suites
├── alembic.ini                              # Alembic database migration configuration
├── CHANGELOG.md                             # Version history & release notes
└── schema.sql                               # Complete PostgreSQL DDL schema
```

---

## 🚀 Key Features

1. **Stripe Connect Onboarding (`/api/v1/auth/stripe/connect`)**:
   - Validates the tenant UUID in Supabase.
   - Generates and redirects to Stripe Connect OAuth authorization screen with `read_write` scope and state management.

2. **OAuth Callback Handling (`/api/v1/auth/stripe/callback`)**:
   - Handles OAuth error parameters gracefully with redirect to frontend onboarding.
   - Exchanges authorization code for connected `stripe_user_id`.
   - Links the connected account ID to the tenant record in Supabase.
4. **Stripe Connect Webhooks (`/api/v1/webhooks/stripe`)**:
   - Signature verification using `stripe.Webhook.construct_event`.
   - Resolves tenant via `event.get("account")` and matches against Supabase `tenants` table.
   - Ignores unrecognized or non-connected account events gracefully.
   - Automatically ingests invoice failure/payment events into `billing_events`.
   - Dispatches `evaluate_tenant_customers.delay(tenant_id)` on subscription/invoice updates.

   - Enqueues asynchronous 90-day historical data backfill & risk scoring via Celery.
   - Redirects founder to dashboard with `sync=started` state.

5. **SDK API Key Management & Auth (`/api/v1/api-keys`)**:
   - Generates cryptographically secure API keys (`re_live_...`).
   - Stores only the one-way SHA-256 hash (`key_hash`) and display prefix (`re_live_9a8b`) in Supabase.
   - Provides `verify_api_key` FastAPI security dependency for protecting client SDK / telemetry ingestion endpoints.
   - Supports key listing (without exposing secrets) and permanent revocation.

6. **Secured Telemetry Batch Ingestion (`/api/v1/telemetry/batch`)**:
   - Ingests batch usage events from SDK clients.
   - Enforces anti-spoofing by cryptographically deriving and overwriting `tenant_id` from the API key.
   - Stores telemetry rows in `telemetry_events`.

7. **SaaS Billing & Tier Subscriptions (`/api/v1/saas/billing`)**:
   - Generates Stripe Checkout sessions for founders upgrading across platform tiers (`starter`, `growth`, `scale`).
   - Links `tenant_id` via `client_reference_id` and metadata for automated post-checkout provisioning.

8. **Prometheus Observability & Metrics (`/metrics`)**:
   - `http_request_duration_seconds`: Histogram measuring real-time HTTP latency, endpoints, methods, and status codes.
   - `webhook_events_ingested_total`: Counter tracking Stripe Connect and SaaS Billing webhooks.
   - `celery_tasks_processed_total`: Counter tracking asynchronous Celery task execution status.
   - Ready for Prometheus/Grafana or Datadog scraping.

9. **Redis-Backed Tenant Rate Limiting**:
   - Rolling 60-second window rate limiter preventing API exhaustion and DoS attacks on telemetry endpoints.
   - Configurable limits via `RATE_LIMIT_MAX_REQUESTS` (default: 5,000 req/min per tenant).
   - Returns standard HTTP 429 Too Many Requests with `Retry-After` response headers.
   - Fail-open resilience: allows event ingestion to continue if Redis experiences transient connectivity issues.

10. **Plan Tier Limits & Monthly Event Quotas (`app/plan_limits.py`)**:
   - `free`: 100 max subscribers, 5,000 monthly telemetry events.
   - `starter`: 1,000 max subscribers, 50,000 monthly telemetry events.
   - `growth`: 5,000 max subscribers, 500,000 monthly telemetry events.
   - `scale`: 25,000 max subscribers, 2,500,000 monthly telemetry events.
   - Tracks monthly event usage via Redis key `monthly_events:{tenant_id}:{YYYY-MM}` with automatic 35-day TTL.
   - Returns structured HTTP 403 Forbidden with upgrade guidance when limits are crossed.

   - **Grafana Dashboard**: Import `monitoring/grafana-dashboard.json` into Grafana to visualize Webhook Ingestion Rate, p95 Latency, Celery Task Rate, and Error Rates.



3. **Background Worker (`worker.py`)**:
   - Celery task `backfill_stripe_tenant_data` for processing historical Stripe events asynchronously without blocking HTTP requests.

---

## ⚙️ Environment Variables

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

| Variable | Description | Example / Format |
|---|---|---|
| `DATABASE_URL` | Supabase PostgreSQL connection string via PgBouncer | `postgresql://postgres.[project]:[pass]@aws-0-us-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true` |
| `SUPABASE_URL` | Your Supabase project REST API URL | `https://your-project.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (bypasses RLS for worker sweeps) | `eyJhbGciOi...` |
| `REDIS_URL` | Redis broker and rate-limiting connection string | `redis://redis-service:6379/0` |
| `STRIPE_SECRET_KEY` | Stripe live/test secret API key | `sk_live_...` or `sk_test_...` |
| `STRIPE_WEBHOOK_SECRET` | Stripe signing secret for Connect webhook verification | `whsec_...` |
| `STRIPE_BILLING_WEBHOOK_SECRET` | Stripe signing secret for SaaS checkout & subscription webhooks | `whsec_...` |
| `STRIPE_CLIENT_ID` | Stripe Connect client ID for founder onboarding | `ca_...` |
| `RESEND_API_KEY` | Resend API key for automated email workflows | `re_...` |
| `APP_BASE_URL` | Public URL of your Next.js frontend | `https://app.yourretentionengine.com` |
| `API_BASE_URL` | Public URL of your FastAPI backend API | `https://api.yourretentionengine.com` |
| `CELERY_BROKER_URL` | Celery broker URL (defaults to `REDIS_URL`) | `redis://localhost:6379/0` |
| `CELERY_RESULT_BACKEND` | Celery result backend URL (defaults to `REDIS_URL`) | `redis://localhost:6379/0` |

---

## 🛠️ Local Development

### 1. Install Dependencies
```bash
python -m pip install -r requirements.txt
```

### 2. Start Redis (Docker)
```bash
docker run -d -p 6379:6379 --name redis redis:7-alpine
```

### 3. Start the Celery Worker
```bash
celery -A worker.celery_app worker --loglevel=info
```

### 4. Start the FastAPI Service
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Interactive API documentation will be available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

---

## 🐳 Running with Docker Compose (Full Stack + Observability)

Run the entire microservice stack (API, Worker, Redis, Frontend, Prometheus, and Grafana) with a single command:

```bash
docker-compose up --build
```

### Access URLs & Endpoints:
- **FastAPI Backend**: `http://localhost:8000` (Docs: `http://localhost:8000/docs`)
- **Next.js Frontend**: `http://localhost:3000`
- **Prometheus Scraper**: `http://localhost:9090`
- **Grafana Production Dashboard**: `http://localhost:3001`
  - **Login**: `admin` / `admin`
  - Pre-loaded with the **Retention Engine Production Health** dashboard!


---

## ☸️ Production Kubernetes Deployment

Deploy the entire stack (API, Celery workers, Redis, and Secrets) to a Kubernetes cluster:

```bash
kubectl apply -f k8s/retention-engine.yaml
```


---

## 🚀 CI/CD Automation (GitHub Actions & GHCR)

The repository includes automated CI/CD at `.github/workflows/deploy.yml`:
1. **Automated Testing**: Runs pytest suite on every push to `main`.
2. **Container Build & Push**: Builds and pushes Docker images directly to GitHub Container Registry (`ghcr.io/retention-engine-ai/retention-engine`) with zero manual credentials needed (uses automatic `GITHUB_TOKEN`).
3. **Continuous Deployment**: Applies Kubernetes manifests via `azure/k8s-deploy` to production when `KUBE_CONFIG_DATA` is provided.

### Optional GitHub Secret (for Kubernetes CD)
- `KUBE_CONFIG_DATA`: Base64-encoded or raw `kubeconfig` YAML content granting cluster deployment access (only needed if deploying to a live Kubernetes cluster).
- `SLACK_WEBHOOK_URL`: Slack Incoming Webhook URL for real-time deployment success/failure alerts.



---

## 🧪 Running Tests

Execute the test suite using `pytest`:

```bash
pytest tests/ -v
```

---

## 📚 Operational Documentation & Runbooks

### Stripe Billing & Entitlements

Operational documentation and rollout records for the Stripe Billing & Entitlements subsystem (24-hour post-deploy window closed `2026-12-18` with zero incidents):

- **[Release Retrospective](./docs/retros/2026-12-18-stripe-billing-entitlements.md)** — Rollout summary, what went well, learnings, and follow-up action items.
- **[Webhook Operations Runbook](./docs/runbooks/stripe-webhooks.md)** — `STRIPE_WEBHOOKS_PAUSED` kill-switch vs. Stripe Dashboard endpoint pause guide, Slack announcement templates, and failed-event replay SQL sequence.
- **[Entitlement Drift Query](./scripts/check_stripe_entitlement_drift.sql)** — Read-only SQL check verifying `org_entitlements` matches the latest `processed` Stripe webhook events.

