"""The 120/minute default applies to every API route without its own limit (SlowAPIASGIMiddleware); health
checks are exempt. Before, only the decorated routes were limited."""

from collections.abc import Iterator

import pytest
from httpx import AsyncClient

from app.core.ratelimit import DEFAULT_LIMIT, limiter

pytestmark = pytest.mark.db

PER_MINUTE = int(DEFAULT_LIMIT.split("/")[0])


@pytest.fixture
def rate_limits_on() -> Iterator[None]:
    limiter.enabled = True
    limiter.reset()
    yield
    limiter.enabled = False
    limiter.reset()


@pytest.mark.usefixtures("rate_limits_on")
async def test_an_undecorated_route_gets_the_default_limit(api: AsyncClient) -> None:
    codes = [(await api.get("/api/v1/clubs/stats")).status_code for _ in range(PER_MINUTE)]
    assert set(codes) == {200}
    r = await api.get("/api/v1/clubs/stats")
    assert r.status_code == 429
    assert r.json()["error"]["code"] == "RATE_LIMITED"
    assert 1 <= int(r.headers["retry-after"]) <= 60


@pytest.mark.usefixtures("rate_limits_on")
async def test_health_is_never_throttled(api: AsyncClient) -> None:
    codes = {(await api.get("/api/v1/health")).status_code for _ in range(PER_MINUTE + 30)}
    assert codes == {200}
    assert (await api.get("/api/v1/health/ready")).status_code == 200


async def test_limits_are_off_when_disabled(api: AsyncClient) -> None:
    # RATE_LIMIT_ENABLED=false (tests, the E2E trial stack): no 429 even past the default
    assert not limiter.enabled
    codes = {(await api.get("/api/v1/clubs/stats")).status_code for _ in range(PER_MINUTE + 5)}
    assert codes == {200}
