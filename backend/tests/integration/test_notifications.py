import pytest
from bson import ObjectId
from httpx import AsyncClient

from app.db import collections as C
from app.services import email, notifications
from tests.factories import auth, register
from tests.integration.test_booking_flows import _invite_booking, frozen  # noqa: F401  (fixture)

pytestmark = pytest.mark.db


async def test_create_list_read_and_unread_count(api: AsyncClient) -> None:
    u = await register(api)
    uid = ObjectId(u["id"])
    ids = [
        await notifications.create(None, uid, "booking_confirmed", "Booking confirmed", "Saar · Court 1", path="/b/X"),
        await notifications.create(None, uid, "invite_received", "Ali invited you to play", "Riffa · Court 1"),
    ]
    h = auth(u["token"])
    page = (await api.get("/api/v1/notifications", headers=h)).json()
    assert [n["title"] for n in page["items"]] == ["Ali invited you to play", "Booking confirmed"]
    assert page["items"][0]["actionState"] == "pending"
    unread = (await api.get("/api/v1/notifications/unread-count", headers=h)).json()
    assert unread["count"] == 2
    assert unread["latest"]["title"] == "Ali invited you to play"
    assert (await api.post(f"/api/v1/notifications/{ids[0]}/read", headers=h)).status_code == 204
    assert (await api.get("/api/v1/notifications/unread-count", headers=h)).json()["count"] == 1
    assert (await api.post("/api/v1/notifications/read-all", headers=h)).status_code == 204
    assert (await api.get("/api/v1/notifications/unread-count", headers=h)).json()["count"] == 0


async def test_cannot_read_someone_elses(api: AsyncClient) -> None:
    a = await register(api)
    b = await register(api)
    nid = await notifications.create(None, ObjectId(a["id"]), "booking_confirmed", "T", "B")
    r = await api.post(f"/api/v1/notifications/{nid}/read", headers=auth(b["token"]))
    assert r.status_code == 404


async def test_pagination_cursor(api: AsyncClient) -> None:
    u = await register(api)
    for i in range(5):
        await notifications.create(None, ObjectId(u["id"]), "booking_confirmed", f"N{i}", "B")
    h = auth(u["token"])
    first = (await api.get("/api/v1/notifications?limit=3", headers=h)).json()
    assert len(first["items"]) == 3
    assert first["nextCursor"]
    second = (await api.get(f"/api/v1/notifications?limit=3&cursor={first['nextCursor']}", headers=h)).json()
    assert len(second["items"]) == 2
    assert second["nextCursor"] is None


async def test_deliver_respects_email_preference(api: AsyncClient) -> None:
    on = await register(api)
    off = await register(api)
    await C.users().update_one({"_id": ObjectId(off["id"])}, {"$set": {"prefs.emailNotifications": False}})
    n1 = await notifications.create(None, ObjectId(on["id"]), "slot_freed", "A court just freed up!", "Saar 22:00")
    n2 = await notifications.create(None, ObjectId(off["id"]), "slot_freed", "A court just freed up!", "Saar 22:00")
    email.outbox.clear()
    await notifications.deliver([n1, n2])
    assert [m.to for m in email.outbox] == [on["payload"]["email"]]
    statuses = {d["_id"]: d["emailStatus"] async for d in C.notifications().find({})}
    assert statuses == {n1: "sent", n2: "skipped"}


@pytest.mark.usefixtures("frozen")
async def test_booking_confirmation_email_has_the_code_in_the_subject(api: AsyncClient) -> None:
    email.outbox.clear()
    ctx = await _invite_booking(api, mode="at_club", n_invitees=0)
    code = ctx["booking"]["code"]
    mine = [m for m in email.outbox if m.to == ctx["booker"]["doc"]["email"]]
    assert [m.subject for m in mine] == [f"Booking confirmed · {code}"]
    assert "View your booking: http" in mine[0].text
