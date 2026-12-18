import os
from typing import Optional, List
from pydantic import BaseModel, Field
from fastapi import APIRouter, HTTPException, Depends, Query, status
from supabase import create_client, Client
from dotenv import load_dotenv

from app.security import create_tenant_api_key, verify_api_key

load_dotenv()

supabase: Client = create_client(
    os.getenv("SUPABASE_URL", "https://placeholder-project.supabase.co"),
    os.getenv("SUPABASE_SERVICE_ROLE_KEY", "placeholder-key"),
)

router = APIRouter(prefix="/api/v1/api-keys", tags=["API Keys"])


class CreateApiKeyRequest(BaseModel):
    tenant_id: str = Field(..., description="UUID of the tenant")
    name: Optional[str] = Field("Default SDK Key", description="Friendly name for the key")


class CreateApiKeyResponse(BaseModel):
    id: str
    tenant_id: str
    name: str
    prefix: str
    api_key: str = Field(..., description="Plain-text API key. Store securely; this is shown only once.")
    created_at: Optional[str] = None
    warning: str = "Save this key now. It will not be shown again."


class ApiKeyListItem(BaseModel):
    id: str
    tenant_id: str
    name: str
    prefix: str
    created_at: Optional[str] = None
    last_used_at: Optional[str] = None


@router.post("", response_model=CreateApiKeyResponse, status_code=status.HTTP_201_CREATED)
async def create_api_key(payload: CreateApiKeyRequest):
    """
    Generates a new SDK API key for the specified tenant.
    The plain-text key is returned only in this response and cannot be retrieved again.
    """
    # Verify tenant exists
    tenant_res = supabase.table("tenants").select("id").eq("id", payload.tenant_id).execute()
    if not tenant_res.data:
        raise HTTPException(status_code=404, detail="Tenant not found")

    raw_key, record = create_tenant_api_key(
        supabase_client=supabase,
        tenant_id=payload.tenant_id,
        name=payload.name or "Default SDK Key",
    )
    if not record:
        raise HTTPException(status_code=500, detail="Failed to create API key")

    return CreateApiKeyResponse(
        id=record.get("id", ""),
        tenant_id=record.get("tenant_id", payload.tenant_id),
        name=record.get("name", payload.name or "Default SDK Key"),
        prefix=record.get("prefix", raw_key[:12]),
        api_key=raw_key,
        created_at=record.get("created_at"),
    )


@router.get("", response_model=List[ApiKeyListItem])
async def list_api_keys(tenant_id: str = Query(..., description="Tenant UUID")):
    """
    Lists all active API keys for a tenant. Does not expose key secrets or hashes.
    """
    res = (
        supabase.table("api_keys")
        .select("id, tenant_id, name, prefix, created_at, last_used_at")
        .eq("tenant_id", tenant_id)
        .order("created_at", desc=True)
        .execute()
    )
    return res.data or []


@router.delete("/{key_id}", status_code=status.HTTP_204_NO_CONTENT)
async def revoke_api_key(key_id: str, tenant_id: Optional[str] = Query(None)):
    """
    Permanently revokes (deletes) an API key.
    """
    query = supabase.table("api_keys").delete().eq("id", key_id)
    if tenant_id:
        query = query.eq("tenant_id", tenant_id)
    
    res = query.execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="API key not found")
    return None


@router.get("/me", tags=["SDK Verification"])
async def get_authenticated_sdk_context(tenant_id: str = Depends(verify_api_key)):
    """
    Validates an SDK API key and returns the authenticated tenant ID.
    Protected endpoint using the verify_api_key dependency.
    """
    return {
        "status": "authenticated",
        "tenant_id": tenant_id,
    }
