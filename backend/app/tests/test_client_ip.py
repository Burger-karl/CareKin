"""client_ip: which address per-IP limits and audit rows use (issue #44).

Browser traffic reaches the API only through the web app's server-side proxy, so the
socket address is the proxy's for every visitor. The proxy sends the visitor's IP in
X-CareKin-Client-IP with the shared secret; anything else must not be able to set it.
"""

from __future__ import annotations

from pydantic import SecretStr
from starlette.requests import Request

from app.config import get_settings
from app.core.audit import PROXY_CLIENT_IP_HEADER, PROXY_SECRET_HEADER, client_ip

SECRET = "s" * 40
PROXY_ADDR = "10.0.0.5"


def _request(
    headers: dict[str, str] | None = None, client: tuple[str, int] | None = (PROXY_ADDR, 4000)
) -> Request:
    scope = {
        "type": "http",
        "method": "POST",
        "path": "/",
        "headers": [(k.lower().encode(), v.encode()) for k, v in (headers or {}).items()],
        "client": client,
    }
    return Request(scope)


def _settings(secret: str | None = SECRET):
    return get_settings().model_copy(
        update={"PROXY_SHARED_SECRET": SecretStr(secret) if secret is not None else None}
    )


def test_uses_forwarded_ip_when_secret_matches():
    req = _request({PROXY_CLIENT_IP_HEADER: "102.89.1.7", PROXY_SECRET_HEADER: SECRET})
    assert client_ip(req, _settings()) == "102.89.1.7"


def test_accepts_ipv6():
    req = _request({PROXY_CLIENT_IP_HEADER: "2c0f:f5c0::1", PROXY_SECRET_HEADER: SECRET})
    assert client_ip(req, _settings()) == "2c0f:f5c0::1"


def test_wrong_secret_falls_back_to_socket_address():
    req = _request({PROXY_CLIENT_IP_HEADER: "102.89.1.7", PROXY_SECRET_HEADER: "guess"})
    assert client_ip(req, _settings()) == PROXY_ADDR


def test_missing_secret_header_falls_back_to_socket_address():
    req = _request({PROXY_CLIENT_IP_HEADER: "102.89.1.7"})
    assert client_ip(req, _settings()) == PROXY_ADDR


def test_header_ignored_when_no_secret_configured():
    # Without a configured secret nobody can be trusted, not even a caller that sends one.
    req = _request({PROXY_CLIENT_IP_HEADER: "102.89.1.7", PROXY_SECRET_HEADER: SECRET})
    assert client_ip(req, _settings(None)) == PROXY_ADDR


def test_x_forwarded_for_alone_is_never_trusted():
    req = _request({"x-forwarded-for": "1.2.3.4"})
    assert client_ip(req, _settings()) == PROXY_ADDR


def test_invalid_forwarded_ip_falls_back_to_socket_address():
    req = _request({PROXY_CLIENT_IP_HEADER: "not-an-ip", PROXY_SECRET_HEADER: SECRET})
    assert client_ip(req, _settings()) == PROXY_ADDR


def test_no_request_or_client():
    assert client_ip(None, _settings()) is None
    assert client_ip(_request(client=None), _settings()) is None
    # The test client reports "testclient", which is not a valid inet value.
    assert client_ip(_request(client=("testclient", 50000)), _settings()) is None
