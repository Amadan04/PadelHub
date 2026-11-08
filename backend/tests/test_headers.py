"""Security headers on API responses (spec/09 "Transport and headers")."""

from httpx import ASGITransport, AsyncClient

from app.main import create_app


async def _get(path: str, headers: dict[str, str] | None = None) -> dict[str, str]:
    async with AsyncClient(transport=ASGITransport(app=create_app()), base_url="http://test") as c:
        r = await c.get(path, headers=headers or {})
    return dict(r.headers)


async def test_every_response_has_the_security_headers() -> None:
    h = await _get("/api/v1/health")
    assert h["x-content-type-options"] == "nosniff"
    assert h["referrer-policy"] == "strict-origin-when-cross-origin"
    assert h["x-frame-options"] == "DENY"
    assert h["permissions-policy"] == "camera=(), microphone=(), geolocation=()"
    assert h["content-security-policy"].startswith("default-src 'none'")
    assert "cache-control" not in h  # anonymous, not credentialed
    assert "strict-transport-security" not in h  # production only


async def test_credentialed_requests_are_not_stored() -> None:
    h = await _get("/api/v1/nope", {"Authorization": "Bearer x"})
    assert h["cache-control"] == "no-store"
    assert h["x-content-type-options"] == "nosniff"  # errors too


async def test_docs_keep_their_own_csp() -> None:
    h = await _get("/api/docs")
    assert "content-security-policy" not in h
    assert h["x-content-type-options"] == "nosniff"
