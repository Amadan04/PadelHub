"""HEAD on API routes answers like GET without a body (P-14)."""

from httpx import ASGITransport, AsyncClient

from app.main import create_app


async def test_head_health_is_200_without_body() -> None:
    async with AsyncClient(transport=ASGITransport(app=create_app()), base_url="http://test") as c:
        get = await c.get("/api/v1/health")
        head = await c.head("/api/v1/health")
    assert head.status_code == 200
    assert head.content == b""
    assert head.headers["content-type"] == get.headers["content-type"]
    assert head.headers["content-length"] == get.headers["content-length"]
    assert head.headers["x-content-type-options"] == "nosniff"


async def test_head_keeps_auth_and_unknown_routes() -> None:
    async with AsyncClient(transport=ASGITransport(app=create_app()), base_url="http://test") as c:
        assert (await c.head("/api/v1/me")).status_code == 401  # same access rules as GET
        missing = await c.head("/api/v1/nope")
    assert missing.status_code == 404
    assert missing.content == b""
