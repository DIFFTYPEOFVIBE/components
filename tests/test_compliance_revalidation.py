from __future__ import annotations

import os
from typing import Any
from unittest.mock import MagicMock, patch

# Ensure module-level DATABASE_URL check passes during import
os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost:5432/test_db")

import httpx
import pytest

from app.workers import compliance_scraper


class _FakeResponse:
    def __init__(
        self,
        *,
        status_code: int = 200,
        json_body: dict[str, Any] | None = None,
        raise_exc: Exception | None = None,
    ):
        self.status_code = status_code
        self._json_body = json_body
        self.content = b"{}" if json_body is not None else b""
        self._raise_exc = raise_exc

    def raise_for_status(self) -> None:
        if self._raise_exc is not None:
            raise self._raise_exc

    def json(self) -> dict[str, Any]:
        return self._json_body or {}


def _make_httpx_client_ctx(response: _FakeResponse | None = None, side_effect: Exception | None = None):
    mock_client = MagicMock()
    if side_effect is not None:
        mock_client.post.side_effect = side_effect
    else:
        mock_client.post.return_value = response

    mock_ctx = MagicMock()
    mock_ctx.__enter__.return_value = mock_client
    mock_ctx.__exit__.return_value = False
    return mock_ctx, mock_client


# ---------------------------------------------------------------------------
# 1. Successful Revalidation
# ---------------------------------------------------------------------------
def test_trigger_nextjs_revalidation_success():
    fake_resp = _FakeResponse(
        status_code=200,
        json_body={
            "revalidated": True,
            "paths": [
                "/compliance",
                "/sitemap.xml",
                "/compliance/indiana/sales-tax-nexus-threshold",
            ],
        },
    )
    mock_ctx, mock_client = _make_httpx_client_ctx(response=fake_resp)

    with (
        patch.object(compliance_scraper, "NEXTJS_APP_URL", "https://compliance.example.com"),
        patch.object(compliance_scraper, "REVALIDATE_SECRET", "super-secret-token"),
        patch.object(compliance_scraper.httpx, "Client", return_value=mock_ctx) as mock_client_cls,
    ):
        result = compliance_scraper.trigger_nextjs_revalidation(
            state_slug="indiana",
            rule_slug="sales-tax-nexus-threshold",
            url_path="/compliance/indiana/sales-tax-nexus-threshold",
        )

    assert result["revalidated"] is True
    assert result["status_code"] == 200
    assert "/compliance/indiana/sales-tax-nexus-threshold" in result["response"]["paths"]

    mock_client_cls.assert_called_once_with(timeout=compliance_scraper.REVALIDATE_TIMEOUT_SECONDS)
    mock_client.post.assert_called_once_with(
        "https://compliance.example.com/api/revalidate",
        json={
            "pages": [
                {
                    "state_slug": "indiana",
                    "rule_slug": "sales-tax-nexus-threshold",
                    "url_path": "/compliance/indiana/sales-tax-nexus-threshold",
                }
            ]
        },
        headers={
            "Content-Type": "application/json",
            "x-revalidate-secret": "super-secret-token",
        },
    )


# ---------------------------------------------------------------------------
# 2. Missing REVALIDATE_SECRET
# ---------------------------------------------------------------------------
def test_trigger_nextjs_revalidation_missing_secret_skips_request():
    with (
        patch.object(compliance_scraper, "REVALIDATE_SECRET", ""),
        patch.object(compliance_scraper.httpx, "Client") as mock_client_cls,
    ):
        result = compliance_scraper.trigger_nextjs_revalidation(
            state_slug="texas",
            rule_slug="franchise-tax-calculator-and-rules",
            url_path="/compliance/texas/franchise-tax-calculator-and-rules",
        )

    assert result == {
        "revalidated": False,
        "reason": "missing_secret",
    }
    mock_client_cls.assert_not_called()



# ---------------------------------------------------------------------------
# 3. HTTP Errors & Transport Exceptions
# ---------------------------------------------------------------------------
@pytest.mark.parametrize("status_code", [401, 500, 502])
def test_trigger_nextjs_revalidation_http_error_returns_failure(status_code: int):
    req = httpx.Request("POST", "https://compliance.example.com/api/revalidate")
    resp = httpx.Response(status_code=status_code, request=req)
    http_err = httpx.HTTPStatusError(
        f"Server returned {status_code}",
        request=req,
        response=resp,
    )
    fake_resp = _FakeResponse(status_code=status_code, raise_exc=http_err)
    mock_ctx, _ = _make_httpx_client_ctx(response=fake_resp)

    with (
        patch.object(compliance_scraper, "NEXTJS_APP_URL", "https://compliance.example.com"),
        patch.object(compliance_scraper, "REVALIDATE_SECRET", "super-secret-token"),
        patch.object(compliance_scraper.httpx, "Client", return_value=mock_ctx),
    ):
        result = compliance_scraper.trigger_nextjs_revalidation(
            state_slug="california",
            rule_slug="sales-tax-nexus-threshold",
            url_path="/compliance/california/sales-tax-nexus-threshold",
        )

    assert result["revalidated"] is False
    assert str(status_code) in result["error"]


def test_trigger_nextjs_revalidation_timeout_returns_failure():
    mock_ctx, _ = _make_httpx_client_ctx(side_effect=httpx.ReadTimeout("Timed out"))

    with (
        patch.object(compliance_scraper, "NEXTJS_APP_URL", "https://compliance.example.com"),
        patch.object(compliance_scraper, "REVALIDATE_SECRET", "super-secret-token"),
        patch.object(compliance_scraper.httpx, "Client", return_value=mock_ctx),
    ):
        result = compliance_scraper.trigger_nextjs_revalidation(
            state_slug="new-york",
            rule_slug="remote-employee-nexus-rules",
            url_path="/compliance/new-york/remote-employee-nexus-rules",
        )

    assert result["revalidated"] is False
    assert "Timed out" in result["error"]

