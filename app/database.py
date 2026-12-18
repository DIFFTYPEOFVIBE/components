import os
from typing import AsyncGenerator
from urllib.parse import urlparse, parse_qs, urlencode, urlunparse
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import declarative_base
from dotenv import load_dotenv

load_dotenv()

RAW_DATABASE_URL = os.getenv("DATABASE_URL")


def format_async_database_url(raw_url: str | None) -> str:
    """
    Adapts standard PostgreSQL connection strings (e.g. from Supabase / Heroku)
    to the asyncpg driver dialect (postgresql+asyncpg://) and strips query params
    like 'pgbouncer=true' or 'connection_limit' that are incompatible with asyncpg.
    """
    if not raw_url:
        return "sqlite+aiosqlite:///:memory:"

    url = raw_url.strip()
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql+asyncpg://", 1)
    elif url.startswith("postgresql://") and not url.startswith("postgresql+asyncpg://"):
        url = url.replace("postgresql://", "postgresql+asyncpg://", 1)

    parsed = urlparse(url)
    if parsed.query:
        query_params = parse_qs(parsed.query)
        # Remove query parameters that asyncpg rejects
        query_params.pop("pgbouncer", None)
        query_params.pop("connection_limit", None)
        new_query = urlencode(query_params, doseq=True)
        url = urlunparse((
            parsed.scheme,
            parsed.netloc,
            parsed.path,
            parsed.params,
            new_query,
            parsed.fragment,
        ))

    return url


ASYNC_DATABASE_URL = format_async_database_url(RAW_DATABASE_URL)

is_asyncpg = "asyncpg" in ASYNC_DATABASE_URL
connect_args = {"statement_cache_size": 0} if is_asyncpg else {}
engine_kwargs = {
    "pool_pre_ping": True,
    "connect_args": connect_args,
}

if not ASYNC_DATABASE_URL.startswith("sqlite"):
    engine_kwargs.update({
        "pool_size": 10,
        "max_overflow": 20,
    })

# PgBouncer Transaction Mode requires disabling prepared statement caching (statement_cache_size: 0)
engine = create_async_engine(
    ASYNC_DATABASE_URL,
    **engine_kwargs,
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)

Base = declarative_base()


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI Dependency providing an async database session per request."""
    async with AsyncSessionLocal() as session:
        yield session
