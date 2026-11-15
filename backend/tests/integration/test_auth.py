from typing import Any

import pytest
from httpx import AsyncClient

from app.db import collections as C
from app.services import email
from tests.factories import auth, manager_payload, player_payload, register

pytestmark = pytest.mark.db


def _token_from(body: str, marker: str) -> str:
    return body.split(marker, 1)[1].split()[0].strip()


async def test_register_player_sends_verification_and_sets_cookie(api: AsyncClient) -> None:
    payload = player_payload(name="Hussain Humood")
    r = await api.post("/api/v1/auth/register", json=payload)
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["user"]["role"] == "player"
    assert body["user"]["emailVerified"] is False
    assert body["user"]["initials"] == "HH"
    assert "ph_rt" in r.cookies
    assert email.outbox[-1].subject == "Verify your email"
    user = await C.users().find_one({"email": payload["email"]})
    assert user
    assert user["passwordHash"].startswith("$2b$12$")
    assert await C.audit_logs().count_documents({"action": "user.register"}) == 1


async def test_register_manager_creates_pending_club(api: AsyncClient) -> None:
    r = await api.post("/api/v1/auth/register", json=manager_payload())
    assert r.status_code == 201, r.text
    user = r.json()["user"]
    assert user["role"] == "club_manager"
    assert user["club"]["status"] == "pending"
    club = await C.clubs().find_one({"slug": user["club"]["slug"]})
    assert club
    assert len(club["weeklySchedule"]) == 7
    assert [str(m) for m in club["managerIds"]] == [user["id"]]


@pytest.mark.parametrize(
    ("over", "field"),
    [
        ({"phone": "12345"}, "phone"),
        ({"username": "A!"}, "username"),
        ({"email": "nope"}, "email"),
        ({"password": "short"}, "password"),
    ],
)
async def test_register_validation(api: AsyncClient, over: dict[str, Any], field: str) -> None:
    r = await api.post("/api/v1/auth/register", json=player_payload(**over))
    assert r.status_code == 422
    assert field in str(r.json()["error"]["details"])


@pytest.mark.parametrize(
    ("password", "message"),
    [
        ("courtcourt", "one letter and one number"),
        ("1234567890", "one letter and one number"),
        ("PADEL-2026-x", None),
    ],
)
async def test_password_needs_letters_and_digits(api: AsyncClient, password: str, message: str | None) -> None:
    r = await api.post("/api/v1/auth/register", json=player_payload(password=password))
    if message is None:
        assert r.status_code == 201, r.text
    else:
        assert r.status_code == 422
        assert message in r.json()["error"]["message"]


async def test_password_may_not_contain_username_or_email(api: AsyncClient) -> None:
    by_name = player_payload(username="sandstorm7")
    r = await api.post("/api/v1/auth/register", json={**by_name, "password": "Sandstorm7-padel"})
    assert r.status_code == 422
    assert "username or email" in r.json()["error"]["message"]
    by_mail = player_payload(email="falconwing@example.com")
    r = await api.post("/api/v1/auth/register", json={**by_mail, "password": "my-falconwing-9"})
    assert r.status_code == 422


async def test_common_password_rejected(api: AsyncClient) -> None:
    r = await api.post("/api/v1/auth/register", json=player_payload(password="password123"))
    assert r.status_code == 422
    assert "too common" in r.json()["error"]["message"]


async def test_duplicate_email_username_phone(api: AsyncClient) -> None:
    first = await register(api)
    p = first["payload"]
    for field in ("email", "username", "phone"):
        r = await api.post("/api/v1/auth/register", json=player_payload(**{field: p[field]}))
        assert r.status_code == 409
        assert r.json()["error"]["details"]["field"] == field
    assert await C.users().count_documents({}) == 1


async def test_manager_needs_club(api: AsyncClient) -> None:
    r = await api.post("/api/v1/auth/register", json=player_payload(role="club_manager"))
    assert r.status_code == 422


async def test_login_by_email_or_username_and_me(api: AsyncClient) -> None:
    u = await register(api)
    p = u["payload"]
    token = ""
    for ident in (p["email"].upper(), p["username"]):
        r = await api.post("/api/v1/auth/login", json={"identifier": ident, "password": p["password"]})
        assert r.status_code == 200, r.text
        token = r.json()["accessToken"]
    me = await api.get("/api/v1/me", headers=auth(token))
    assert me.status_code == 200
    assert me.json()["username"] == p["username"]


async def test_login_wrong_password_is_generic(api: AsyncClient) -> None:
    u = await register(api)
    r = await api.post("/api/v1/auth/login", json={"identifier": u["payload"]["email"], "password": "wrong-pass-1"})
    assert r.status_code == 401
    r2 = await api.post("/api/v1/auth/login", json={"identifier": "ghost@example.com", "password": "wrong-pass-1"})
    assert r2.status_code == 401
    assert r.json()["error"]["message"] == r2.json()["error"]["message"]


async def test_refresh_rotates_and_logout_revokes(api: AsyncClient) -> None:
    await register(api)
    first = api.cookies.get("ph_rt")
    r = await api.post("/api/v1/auth/refresh")
    assert r.status_code == 200, r.text
    second = api.cookies.get("ph_rt")
    assert second
    assert second != first
    out = await api.post("/api/v1/auth/logout")
    assert out.status_code == 204
    api.cookies.set("ph_rt", second, path="/api/v1/auth")
    again = await api.post("/api/v1/auth/refresh")
    assert again.status_code == 401


async def test_refresh_requires_csrf_header(api: AsyncClient) -> None:
    await register(api)
    r = await api.post("/api/v1/auth/refresh", headers={"X-Requested-With": "nope"})
    assert r.status_code == 403
    r = await api.post("/api/v1/auth/refresh", headers={"Origin": "https://evil.example"})
    assert r.status_code == 403


async def test_refresh_without_a_cookie_is_a_guest_not_an_error(api: AsyncClient) -> None:
    # logged-out page loads check for a session; no cookie = 204 (no 401 in the console), and no cookie is set
    r = await api.post("/api/v1/auth/refresh")
    assert r.status_code == 204
    assert r.content == b""
    assert "set-cookie" not in r.headers
    # the CSRF check still runs first
    assert (await api.post("/api/v1/auth/refresh", headers={"X-Requested-With": "nope"})).status_code == 403
    # a cookie that is present but unknown is still refused
    api.cookies.set("ph_rt", "not-a-real-token", path="/api/v1/auth")
    assert (await api.post("/api/v1/auth/refresh")).status_code == 401


async def test_verify_email_single_use(api: AsyncClient) -> None:
    await register(api, verified=False)
    raw = _token_from(email.outbox[-1].text, "token=")
    r = await api.post("/api/v1/auth/verify-email", json={"token": raw})
    assert r.status_code == 200
    assert r.json()["emailVerified"] is True
    again = await api.post("/api/v1/auth/verify-email", json={"token": raw})
    assert again.status_code == 410


async def test_forgot_and_reset_password(api: AsyncClient) -> None:
    u = await register(api)
    p = u["payload"]
    r = await api.post("/api/v1/auth/forgot-password", json={"email": "ghost@example.com"})
    assert r.status_code == 204
    sent_before = len(email.outbox)
    r = await api.post("/api/v1/auth/forgot-password", json={"email": p["email"]})
    assert r.status_code == 204
    assert len(email.outbox) == sent_before + 1
    raw = _token_from(email.outbox[-1].text, "token=")
    r = await api.post("/api/v1/auth/reset-password", json={"token": raw, "password": "new-court-pass-2"})
    assert r.status_code == 204
    reused = await api.post("/api/v1/auth/reset-password", json={"token": raw, "password": "x-new-pass-3"})
    assert reused.status_code == 410
    ok = await api.post("/api/v1/auth/login", json={"identifier": p["email"], "password": "new-court-pass-2"})
    assert ok.status_code == 200


async def test_deactivated_user_blocked(api: AsyncClient) -> None:
    u = await register(api)
    await C.users().update_one({"email": u["payload"]["email"]}, {"$set": {"status": "deactivated"}})
    me = await api.get("/api/v1/me", headers=auth(u["token"]))
    assert me.status_code == 403
    assert me.json()["error"]["code"] == "ACCOUNT_DEACTIVATED"


async def test_me_requires_auth(api: AsyncClient) -> None:
    assert (await api.get("/api/v1/me")).status_code == 401
    assert (await api.get("/api/v1/me", headers=auth("garbage"))).status_code == 401


async def test_field_errors_read_as_plain_sentences(api: AsyncClient) -> None:
    """A reserved domain is refused with a message fit to show under the input, not validator internals."""
    r = await api.post("/api/v1/auth/register", json=player_payload(email="layla@example.test"))
    assert r.status_code == 422
    fields = {f["field"]: f["message"] for f in r.json()["error"]["details"]["fields"]}
    assert fields["email"] == "Enter a valid email address."
