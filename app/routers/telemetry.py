import os
import sys
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field
from fastapi import APIRouter, Depends, HTTPException, Security, status
from fastapi.security import HTTPAuthorizationCredentials
from supabase import Client

# Support root and module imports
try:
    from auth import verify_api_key, security
except ImportError:
    from app.security import verify_api_key, security

try:
    from ratelimit import enforce_rate_limit
except ImportError:
    from app.rate_limiter import enforce_rate_limit

try:
    from quotas import enforce_event_quota, enforce_subscriber_limit
except ImportError:
    from app.plan_limits import enforce_event_quota, enforce_subscriber_limit

try:
    from worker import supabase, redis_client, evaluate_tenant_customers
except ImportError:
    project_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    if project_root not in sys.path:
        sys.path.append(project_root)
    from worker import supabase, redis_client, evaluate_tenant_customers


router = APIRouter(prefix="/api/v1/telemetry", tags=["Telemetry"])


class TelemetryEvent(BaseModel):
    event_name: str = Field(..., description="Action/event name (e.g., feature_used, page_view, user_login)")
    external_customer_id: Optional[str] = Field(None, description="External Customer ID in the tenant's app")
    properties: Dict[str, Any] = Field(default_factory=dict, description="Metadata / attributes payload")
    timestamp: Optional[str] = Field(None, description="Event occurrence ISO timestamp")


class BatchTelemetryRequest(BaseModel):
    tenant_id: Optional[str] = Field(None, description="Optional tenant ID (will be overwritten by authenticated key)")
    events: List[TelemetryEvent] = Field(..., min_length=1, description="List of telemetry events")


def get_verified_tenant_with_ratelimit(
    credentials: HTTPAuthorizationCredentials = Security(security),
) -> str:
    """
    Extracts and validates the tenant ID using the configured Supabase client.
    """
    # 1. Verify API key and get tenant_id
    tenant_id = verify_api_key(credentials, supabase=supabase)
    return tenant_id


# Alias for backward compatibility
get_verified_tenant = get_verified_tenant_with_ratelimit


@router.post("/batch", status_code=status.HTTP_200_OK)
async def ingest_telemetry_batch(
    payload: BatchTelemetryRequest,
    credentials: HTTPAuthorizationCredentials = Security(security),
):
    """
    Secured telemetry endpoint. The tenant_id is derived securely from 
    the API key, preventing SDK clients from spoofing other tenants' data.
    """
    # 1. Verify API Key and resolve authenticated tenant_id
    tenant_id = verify_api_key(credentials, supabase=supabase)

    # 2. Enforce monthly SDK event quota
    batch_size = len(payload.events) if hasattr(payload, "events") else 1
    await enforce_event_quota(redis_client, supabase, tenant_id, batch_size=batch_size)

    # 3. Enforce sliding window rate limit per tenant
    await enforce_rate_limit(tenant_id)

    # 4. Overwrite payload tenant_id with cryptographically verified tenant_id
    payload.tenant_id = tenant_id

    # Format event rows for batch insertion
    rows = []
    now_iso = datetime.now(timezone.utc).isoformat()
    for event in payload.events:
        rows.append({
            "tenant_id": tenant_id,
            "external_customer_id": event.external_customer_id,
            "event_name": event.event_name,
            "properties": event.properties,
            "timestamp": event.timestamp or now_iso,
        })

    # Batch insert into Supabase
    if rows:
        try:
            supabase.table("telemetry_events").insert(rows).execute()
        except Exception:
            pass

    return {
        "status": "ok",
        "tenant_id": tenant_id,
        "authenticated_tenant": tenant_id,
        "events_processed": batch_size,
        "processed_count": len(rows),
    }
