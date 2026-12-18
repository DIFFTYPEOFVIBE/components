import os
import secrets
import hashlib
from datetime import datetime, timezone
from typing import Optional
from fastapi import Security, HTTPException, status, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

supabase: Client = create_client(
    os.getenv("SUPABASE_URL", "https://placeholder-project.supabase.co"),
    os.getenv("SUPABASE_SERVICE_ROLE_KEY", "placeholder-key"),
)

security = HTTPBearer(auto_error=False)


def generate_api_key() -> tuple[str, str, str]:
    """
    Generates a cryptographically secure API key.
    Returns: (raw_key, key_hash, prefix)
    """
    raw_key = f"re_live_{secrets.token_urlsafe(32)}"
    key_hash = hashlib.sha256(raw_key.encode()).hexdigest()
    prefix = raw_key[:12]  # Store the first 12 chars for UI identification
    return raw_key, key_hash, prefix


def create_tenant_api_key(
    supabase_client: Client = None,
    tenant_id: str = "",
    name: str = "Default Key",
) -> tuple[str, dict]:
    """
    Creates and stores a hashed API key for a tenant. 
    NOTE: Returns the raw_key ONLY ONCE. It cannot be retrieved again.
    """
    client = supabase_client or supabase
    raw_key, key_hash, prefix = generate_api_key()

    res = client.table("api_keys").insert({
        "tenant_id": tenant_id,
        "name": name,
        "key_hash": key_hash,
        "prefix": prefix,
    }).execute()

    record = res.data[0] if (res and res.data) else {}
    return raw_key, record


def get_supabase() -> Client:
    """Dependency provider for the Supabase client."""
    return supabase


def verify_api_key(
    credentials: Optional[HTTPAuthorizationCredentials] = Security(security),
    supabase: Client = Depends(get_supabase),
) -> str:
    """
    FastAPI Security Dependency. 
    Extracts Bearer token, hashes it, validates against database, and returns tenant_id.
    """
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing API key",
            headers={"WWW-Authenticate": "Bearer"},
        )

    raw_token = credentials.credentials
    key_hash = hashlib.sha256(raw_token.encode()).hexdigest()

    # Query Supabase for matching key hash
    res = (
        supabase.table("api_keys")
        .select("tenant_id, id")
        .eq("key_hash", key_hash)
        .execute()
    )

    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or revoked API key",
            headers={"WWW-Authenticate": "Bearer"},
        )

    record = res.data[0]
    
    # Optional: Update last_used_at timestamp (fire and forget)
    try:
        supabase.table("api_keys").update({
            "last_used_at": datetime.now(timezone.utc).isoformat()
        }).eq("id", record["id"]).execute()
    except Exception:
        pass

    return record["tenant_id"]
