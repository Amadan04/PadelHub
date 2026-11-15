from collections.abc import Iterator

import pytest
import time_machine
from httpx import AsyncClient

from app.core.ratelimit import limiter
from app.core.time import utcnow
from app.db import collections as C
from tests.factories import auth, register

pytestmark = pytest.mark.db


async def _login(api: AsyncClient, ident: str, password: str) -> int:
    r = await api.post("/api/v1/auth/login", json={"identifier": ident, "password": password})
    return r.status_code


async def test_lockout_after_five_failures_then_unlock(api: AsyncClient) -> None:
    u = await register(api)
    p = u["payload"]
    codes = [await _login(api, p["email"], "wrong-pass-1") for _ in range(5)]
    assert codes == [401, 401, 401, 401, 423]
    assert await _login(api, p["email"], p["password"]) == 423  # right password, still locked
    with time_machine.travel(utcnow().timestamp() + 16 * 60, tick=False):
        assert await _login(api, p["email"], p["password"]) == 200
    user = await C.users().find_one({"email": p["email"]})
    assert user
    assert user["failedLogins"] == 0


async def test_success_resets_failure_counter(api: AsyncClient) -> None:
    u = await register(api)
    p = u["payload"]
    for _ in range(3):
        await _login(api, p["email"], "wrong-pass-1")
    assert await _login(api, p["email"], p["password"]) == 200
    for _ in range(4):
        assert await _login(api, p["email"], "wrong-pass-1") == 401


async def test_refresh_token_reuse_revokes_family(api: AsyncClient) -> None:
    await register(api)
    stolen = api.cookies.get("ph_rt")
    assert (await api.post("/api/v1/auth/refresh")).status_code == 200
    current = api.cookies.get("ph_rt")
    api.cookies.set("ph_rt", stolen, path="/api/v1/auth")
    assert (await api.post("/api/v1/auth/refresh")).status_code == 401
    api.cookies.set("ph_rt", current, path="/api/v1/auth")
    assert (await api.post("/api/v1/auth/refresh")).status_code == 401  # whole family revoked


async def test_token_version_bump_invalidates_access_tokens(api: AsyncClient) -> None:
    u = await register(api)
    assert (await api.get("/api/v1/me", headers=auth(u["token"]))).status_code == 200
    await C.users().update_one({"email": u["payload"]["email"]}, {"$inc": {"tokenVersion": 1}})
    r = await api.get("/api/v1/me", headers=auth(u["token"]))
    assert r.status_code == 401
    assert r.json()["error"]["code"] == "TOKEN_EXPIRED"


@pytest.fixture
def rate_limits_on() -> Iterator[None]:
    limiter.enabled = True
    limiter.reset()
    yield
    limiter.enabled = False
    limiter.reset()


@pytest.mark.usefixtures("rate_limits_on")
async def test_login_rate_limited(api: AsyncClient) -> None:
    codes = [await _login(api, f"ghost{i}@example.com", "wrong-pass-1") for i in range(6)]
    assert codes[:5] == [401] * 5
    assert codes[5] == 429
    r = await api.post("/api/v1/auth/login", json={"identifier": "ghost@example.com", "password": "wrong-pass-1"})
    assert r.status_code == 429
    assert r.json()["error"]["code"] == "RATE_LIMITED"
    assert 1 <= int(r.headers["retry-after"]) <= 60  # the 5/minute window, in whole seconds
