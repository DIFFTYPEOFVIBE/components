from __future__ import annotations

import json
import os
import subprocess
import sys
import threading
import http.server
import pytest


class MockBillingServer(http.server.BaseHTTPRequestHandler):
    def do_POST(self):
        auth = self.headers.get("Authorization", "")
        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length) if length > 0 else b""

        if self.path == "/api/compliance/check":
            if "unentitled_token" in auth:
                self.send_response(403)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(json.dumps({"detail": {"code": "entitlement_required"}}).encode("utf-8"))
            elif "quota_exceeded_token" in auth:
                self.send_response(402)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(json.dumps({"detail": {"code": "quota_exceeded"}}).encode("utf-8"))
            else:
                self.send_response(400)
                self.end_headers()
        elif self.path == "/api/billing/checkout-session":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"url": "https://checkout.stripe.com/c/pay/cs_mock_123"}).encode("utf-8"))
        elif self.path == "/api/billing/portal-session":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"url": "https://billing.stripe.com/p/session/bps_mock_123"}).encode("utf-8"))
        else:
            self.send_response(404)
            self.end_headers()

    def log_message(self, format, *args):
        pass


@pytest.fixture
def ephemeral_mock_server():
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), MockBillingServer)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    yield f"http://127.0.0.1:{port}"
    server.shutdown()


@pytest.mark.parametrize("script_name", ["smoke_entitlement_gates.sh", "smoke_test_billing_entitlements.sh"])
def test_smoke_test_script_runs_and_passes(ephemeral_mock_server: str, script_name: str):
    script_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        "scripts",
        script_name,
    )
    assert os.path.exists(script_path), f"Missing script at {script_path}"

    git_bash = "C:\\Program Files\\Git\\bin\\bash.exe"
    bash_bin = git_bash if os.path.exists(git_bash) else "bash"

    env = {
        **os.environ,
        "API_BASE_URL": ephemeral_mock_server,
        "UNENTITLED_TOKEN": "unentitled_token_123",
        "QUOTA_EXCEEDED_TOKEN": "quota_exceeded_token_123",
        "BILLING_TOKEN": "billing_token_123",
    }

    result = subprocess.run(
        [bash_bin, script_path],
        capture_output=True,
        text=True,
        env=env,
        timeout=15,
    )

    assert result.returncode == 0, f"Script failed with output:\nSTDOUT:\n{result.stdout}\nSTDERR:\n{result.stderr}"
    assert "PASS [entitlement_gate_403]: HTTP 403 with code=entitlement_required" in result.stdout
    assert "PASS [entitlement_gate_402]: HTTP 402 with code=quota_exceeded" in result.stdout
    assert "PASS [checkout_session]: https://checkout.stripe.com/" in result.stdout
    assert "PASS [portal_session]: https://billing.stripe.com/" in result.stdout
    assert "ALL SMOKE CHECKS PASSED" in result.stdout
