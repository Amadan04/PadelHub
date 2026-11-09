"""/me: profile, password (signs other devices out), preferences."""

import pytest
from httpx import AsyncClient

from app.db import collections as C
from app.db.collections import oid
from tests.factories import auth, player_payload, register

pytestmark = pytest.mark.db


async def test_profile_edit_and_unique_fields(api: AsyncClient) -> None:
    me = await register(api)
    other = await register(api)
    r = await api.patch(
        "/api/v1/me",
        json={"name": "Hussain Ali", "username": "Hussain.Ali", "phone": "+973 3999 1234"},
        headers=auth(me["token"]),
    )
    assert r.status_code == 200, r.text
    assert (r.json()["name"], r.json()["username"]) == ("Hussain Ali", "hussain.ali")
    taken = await api.patch("/api/v1/me", json={"username": other["user"]["username"]}, headers=auth(me["token"]))
    assert taken.status_code == 409
    assert taken.json()["error"]["details"]["field"] == "username"
    assert (await api.patch("/api/v1/me", json={"phone": "12345"}, headers=auth(me["token"]))).status_code == 422
    assert (await api.patch("/api/v1/me", json={"email": "x@y.bh"}, headers=auth(me["token"]))).status_code == 422
    assert await C.audit_logs().count_documents({"action": "user.profile_updated", "documentId": oid(me["id"])}) == 1


async def test_password_change_signs_out_other_devices(api: AsyncClient) -> None:
    payload = player_payload()
    me = await register(api, payload)
    # a second device
    login = await api.post("/api/v1/auth/login", json={"identifier": payload["email"], "password": payload["password"]})
    other_cookie = login.cookies.get("ph_rt")
    assert other_cookie

    bad = await api.patch(
        "/api/v1/me/password",
        json={"currentPassword": "wrong-one-1", "newPassword": "new-court-time-91"},
        headers=auth(me["token"]),
    )
    assert bad.status_code == 400
    assert bad.json()["error"]["details"]["fields"][0]["field"] == "currentPassword"
    weak = await api.patch(
        "/api/v1/me/password",
        json={"currentPassword": payload["password"], "newPassword": "short"},
        headers=auth(me["token"]),
    )
    assert weak.status_code == 422

    ok = await api.patch(
        "/api/v1/me/password",
        json={"currentPassword": payload["password"], "newPassword": "new-court-time-91"},
        headers=auth(me["token"]),
    )
    assert ok.status_code == 200, ok.text
    assert ok.json()["accessToken"]
    assert "ph_rt=" in ok.headers["set-cookie"]
    assert "Path=/api/v1/auth" in ok.headers["set-cookie"]

    # the old access token and the other device's refresh token are dead; the new token works
    assert (await api.get("/api/v1/me", headers=auth(me["token"]))).status_code == 401
    assert (await api.get("/api/v1/me", headers=auth(ok.json()["accessToken"]))).status_code == 200
    api.cookies.clear()
    api.cookies.set("ph_rt", other_cookie, path="/api/v1/auth")
    stale = await api.post("/api/v1/auth/refresh", headers={"X-Requested-With": "fetch"})
    assert stale.status_code == 401
    relog = await api.post("/api/v1/auth/login", json={"identifier": payload["email"], "password": "new-court-time-91"})
    assert relog.status_code == 200


async def test_preferences(api: AsyncClient) -> None:
    me = await register(api)
    h = auth(me["token"])
    r = await api.patch("/api/v1/me/preferences", json={"emailNotifications": False, "reduceMotion": True}, headers=h)
    assert r.status_code == 200
    assert r.json()["prefs"] == {"emailNotifications": False, "reduceMotion": True}
    r = await api.patch("/api/v1/me/preferences", json={"clearReduceMotion": True}, headers=h)
    assert r.json()["prefs"] == {"emailNotifications": False, "reduceMotion": None}
    both = await api.patch("/api/v1/me/preferences", json={"clearReduceMotion": True, "reduceMotion": False}, headers=h)
    assert both.status_code == 422
