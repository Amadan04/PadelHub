"""UC4 invites + split payments, UC5 cancellation + refunds, UC6 waitlist."""

import uuid
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
import time_machine
from bson import ObjectId
from httpx import AsyncClient

from app.core.money import fils_from_decimal
from app.core.security import create_access_token
from app.db import collections as C
from app.services import email
from tests.builders import make_club
from tests.factories import auth, player_payload, quick_user
from tests.integration.test_bookings import NOW, bh, book, card

pytestmark = pytest.mark.db


@pytest.fixture
def frozen() -> Iterator[None]:
    with time_machine.travel(NOW, tick=False):
        yield


def fresh(user: dict[str, Any]) -> dict[str, str]:
    """A token minted at the current (travelled) time; access tokens only live 15 minutes."""
    return auth(create_access_token(user["doc"]))


async def _invite_booking(
    api: AsyncClient, mode: str = "share_card", n_invitees: int = 2, at: str = "20:30"
) -> dict[str, Any]:
    club = await make_club(courts=2)
    booker = await quick_user(name="Hussain Humood")
    friends = [await quick_user(name=n) for n in ("Ali Hasan", "Maryam Nasser", "Yousif Jaber")[:n_invitees]]
    body: dict[str, Any] = {
        "courtId": str(club["courts"][0]["_id"]),
        "slotStart": bh(at),
        "payMode": mode,
        "invitees": [{"userId": f["id"]} for f in friends],
    }
    if mode != "at_club":
        body["cardToken"] = await card(api, booker["token"])
    r = await book(api, booker["token"], body)
    assert r.status_code == 201, r.text
    return {"club": club, "booker": booker, "friends": friends, "booking": r.json()}


async def invitation_of(user: dict[str, Any]) -> str:
    n = await C.notifications().find_one({"userId": user["oid"], "type": "invite_received"})
    assert n is not None
    return str(n["data"]["invitationId"])


# ---- invitations ----------------------------------------------------------------------------------


@pytest.mark.usefixtures("frozen")
async def test_accept_and_pay_share_by_card(api: AsyncClient) -> None:
    s = await _invite_booking(api)
    ali = s["friends"][0]
    inv = await invitation_of(ali)
    view = (await api.get(f"/api/v1/invitations/{inv}", headers=auth(ali["token"]))).json()
    assert view["bookerName"] == "Hussain Humood"
    assert view["shareFils"] == 4666
    tok = await card(api, ali["token"])
    r = await api.post(
        f"/api/v1/invitations/{inv}/accept",
        json={"payNow": True, "cardToken": tok},
        headers=auth(ali["token"]) | {"Idempotency-Key": uuid.uuid4().hex},
    )
    assert r.status_code == 200, r.text
    b = r.json()
    assert b["players"][1]["inviteStatus"] == "accepted"
    assert b["players"][1]["paid"] is True
    assert b["myRole"] == "invitee"
    note = await C.notifications().find_one({"userId": ali["oid"], "type": "invite_received"})
    assert note is not None
    assert note["actionState"] == "accepted"
    booker_note = await C.notifications().find_one({"userId": s["booker"]["oid"], "type": "invite_accepted"})
    assert booker_note is not None
    assert booker_note["title"] == "Ali is in"
    again = await api.post(f"/api/v1/invitations/{inv}/decline", headers=auth(ali["token"]))
    assert again.status_code == 409


@pytest.mark.usefixtures("frozen")
async def test_decline_recalculates_unpaid_shares(api: AsyncClient) -> None:
    s = await _invite_booking(api, n_invitees=3)  # 14.000 / 4 = 3.500 each, booker paid 3.500
    yousif = s["friends"][2]
    r = await api.post(f"/api/v1/invitations/{await invitation_of(yousif)}/decline", headers=auth(yousif["token"]))
    assert r.status_code == 204
    b = (await api.get(f"/api/v1/bookings/{s['booking']['id']}", headers=auth(s["booker"]["token"]))).json()
    assert [p["shareFils"] for p in b["players"]] == [3500, 5250, 5250, 0]
    assert sum(p["shareFils"] for p in b["players"]) == 14000
    assert b["owedTotalFils"] == 10500


@pytest.mark.usefixtures("frozen")
async def test_booker_marks_cash_and_undoes_it(api: AsyncClient) -> None:
    s = await _invite_booking(api, mode="at_club", n_invitees=1)
    bid = s["booking"]["id"]
    h = auth(s["booker"]["token"])
    r = await api.post(f"/api/v1/bookings/{bid}/players/1/cash", json={"paid": True}, headers=h)
    assert r.status_code == 200, r.text
    assert r.json()["players"][1]["paidMethod"] == "cash"
    assert r.json()["players"][1]["paid"] is True
    again = await api.post(f"/api/v1/bookings/{bid}/players/1/cash", json={"paid": True}, headers=h)
    assert again.status_code == 409
    undo = await api.post(f"/api/v1/bookings/{bid}/players/1/cash", json={"paid": False}, headers=h)
    assert undo.json()["players"][1]["paid"] is False
    kinds = [p["type"] async for p in C.payments().find({}).sort("createdAt", 1)]
    assert kinds == ["cash", "cash_reversal"]
    ali = s["friends"][0]
    forbidden = await api.post(
        f"/api/v1/bookings/{bid}/players/1/cash", json={"paid": True}, headers=auth(ali["token"])
    )
    assert forbidden.status_code == 403


@pytest.mark.usefixtures("frozen")
async def test_booker_pays_remaining_for_everyone(api: AsyncClient) -> None:
    s = await _invite_booking(api)
    bid = s["booking"]["id"]
    tok = await card(api, s["booker"]["token"])
    r = await api.post(
        f"/api/v1/bookings/{bid}/payments",
        json={"playerIndex": "all", "cardToken": tok},
        headers=auth(s["booker"]["token"]) | {"Idempotency-Key": uuid.uuid4().hex},
    )
    assert r.status_code == 200, r.text
    assert r.json()["owedTotalFils"] == 0
    charges = [fils_from_decimal(p["amount"]) async for p in C.payments().find({"type": "charge"}).sort("createdAt", 1)]
    assert charges == [4668, 9332]
    ali = s["friends"][0]
    not_mine = await api.post(
        f"/api/v1/bookings/{bid}/payments",
        json={"playerIndex": 0, "cardToken": await card(api, ali["token"])},
        headers=auth(ali["token"]) | {"Idempotency-Key": uuid.uuid4().hex},
    )
    assert not_mine.status_code == 403


@pytest.mark.usefixtures("frozen")
async def test_leave_add_and_withdraw_invitees(api: AsyncClient) -> None:
    s = await _invite_booking(api, mode="at_club", n_invitees=2)
    bid = s["booking"]["id"]
    ali, maryam = s["friends"]
    inv = await invitation_of(ali)
    await api.post(
        f"/api/v1/invitations/{inv}/accept",
        json={"payNow": False},
        headers=auth(ali["token"]) | {"Idempotency-Key": uuid.uuid4().hex},
    )
    assert (await api.post(f"/api/v1/bookings/{bid}/leave", headers=auth(ali["token"]))).status_code == 204
    hb = auth(s["booker"]["token"])
    b = (await api.get(f"/api/v1/bookings/{bid}", headers=hb)).json()
    assert [p["shareFils"] for p in b["players"]] == [7000, 0, 7000]
    newbie = await quick_user(name="Fatima Al-Sayed")
    added = await api.post(f"/api/v1/bookings/{bid}/invitees", json={"userId": newbie["id"]}, headers=hb)
    assert added.status_code == 200, added.text
    assert [p["shareFils"] for p in added.json()["players"]] == [4668, 0, 4666, 4666]
    dup = await api.post(f"/api/v1/bookings/{bid}/invitees", json={"userId": newbie["id"]}, headers=hb)
    assert dup.status_code == 409
    withdrawn = await api.delete(f"/api/v1/bookings/{bid}/invitees/2", headers=hb)
    assert withdrawn.status_code == 200
    assert withdrawn.json()["players"][2]["inviteStatus"] == "expired"
    assert maryam


@pytest.mark.usefixtures("frozen")
async def test_email_invite_claimed_at_registration(api: AsyncClient) -> None:
    club = await make_club(courts=1)
    booker = await quick_user(name="Hussain Humood")
    email.outbox.clear()
    r = await book(
        api,
        booker["token"],
        {
            "courtId": str(club["courts"][0]["_id"]),
            "slotStart": bh("19:00"),
            "payMode": "at_club",
            "invitees": [{"email": "newbie@example.com"}],
        },
    )
    assert r.status_code == 201
    msg = next(m for m in email.outbox if m.to == "newbie@example.com")
    raw = msg.text.split("/invite/", 1)[1].split()[0]
    preview = (await api.get(f"/api/v1/invitations/claim?token={raw}")).json()
    assert preview["hasAccount"] is False
    assert preview["bookerName"] == "Hussain Humood"
    reg = await api.post("/api/v1/auth/register", json=player_payload(email="newbie@example.com", inviteToken=raw))
    assert reg.status_code == 201, reg.text
    uid = ObjectId(reg.json()["user"]["id"])
    b = await C.bookings().find_one({})
    assert b is not None
    assert b["players"][1]["userId"] == uid
    assert await C.notifications().count_documents({"userId": uid, "type": "invite_received"}) == 1
    assert (await api.get(f"/api/v1/invitations/claim?token={raw}")).status_code == 410


# ---- cancellation -----------------------------------------------------------------------------------


@pytest.mark.usefixtures("frozen")
async def test_cancel_on_time_refunds_and_notifies(api: AsyncClient) -> None:
    s = await _invite_booking(api, mode="full_card", n_invitees=1)
    bid = s["booking"]["id"]
    r = await api.post(f"/api/v1/bookings/{bid}/cancel", json={}, headers=auth(s["booker"]["token"]))
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["status"] == "cancelled"
    assert body["late"] is False
    assert body["refundedFils"] == 14000
    refund = await C.payments().find_one({"type": "refund"})
    assert refund is not None
    assert refund["gatewayRef"].startswith("sim_re_")
    ali = s["friends"][0]
    assert await C.notifications().count_documents({"userId": ali["oid"], "type": "booking_cancelled"}) == 1
    after = (await api.get(f"/api/v1/bookings/{bid}", headers=auth(s["booker"]["token"]))).json()
    assert [p["owesFils"] for p in after["players"]] == [0, 0]  # a cancelled booking owes nothing
    assert sum(p["refundedFils"] for p in after["players"]) == 14000
    assert after["owedTotalFils"] == 0
    again = await api.post(f"/api/v1/bookings/{bid}/cancel", json={}, headers=auth(s["booker"]["token"]))
    assert again.status_code == 409
    counter = await C.day_counters().find_one({})
    assert counter is not None
    assert counter["count"] == 0


async def test_late_cancel_keeps_payment(api: AsyncClient) -> None:
    with time_machine.travel(NOW, tick=False):
        s = await _invite_booking(api, mode="full_card", n_invitees=0, at="16:00")
    with time_machine.travel(datetime(2026, 11, 12, 10, 0, tzinfo=UTC), tick=False):  # 13:00, 3 h before
        b = (await api.get(f"/api/v1/bookings/{s['booking']['id']}", headers=fresh(s["booker"]))).json()
        assert b["isLate"] is True
        assert b["refundPreviewFils"] == 0
        r = await api.post(f"/api/v1/bookings/{s['booking']['id']}/cancel", json={}, headers=fresh(s["booker"]))
    assert r.json()["late"] is True
    assert r.json()["refundedFils"] == 0
    assert await C.payments().count_documents({"type": "refund"}) == 0


async def test_manager_cancel_is_never_late_and_refunds(api: AsyncClient) -> None:
    with time_machine.travel(NOW, tick=False):
        s = await _invite_booking(api, mode="full_card", n_invitees=0, at="16:00")
        mgr = await quick_user(role="club_manager", club_id=s["club"]["_id"])
        other_mgr = await quick_user(role="club_manager", club_id=ObjectId())
    with time_machine.travel(datetime(2026, 11, 12, 12, 0, tzinfo=UTC), tick=False):
        denied = await api.post(f"/api/v1/bookings/{s['booking']['id']}/cancel", json={}, headers=fresh(other_mgr))
        assert denied.status_code == 404
        r = await api.post(
            f"/api/v1/bookings/{s['booking']['id']}/cancel", json={"reason": "Court repair"}, headers=fresh(mgr)
        )
    assert r.status_code == 200, r.text
    assert r.json()["late"] is False
    assert r.json()["refundedFils"] == 12000
    assert r.json()["cancelledByRole"] == "club_manager"


@pytest.mark.usefixtures("frozen")
async def test_invitee_cannot_cancel_and_started_games_cannot_be_cancelled(api: AsyncClient) -> None:
    s = await _invite_booking(api, mode="at_club", n_invitees=1)
    ali = s["friends"][0]
    r = await api.post(f"/api/v1/bookings/{s['booking']['id']}/cancel", json={}, headers=auth(ali["token"]))
    assert r.status_code == 403
    with time_machine.travel(NOW + timedelta(hours=11), tick=False):  # 21:00, game started at 20:30
        late = await api.post(f"/api/v1/bookings/{s['booking']['id']}/cancel", json={}, headers=fresh(s["booker"]))
    assert late.status_code == 409


# ---- waitlist ---------------------------------------------------------------------------------------


@pytest.mark.usefixtures("frozen")
async def test_waitlist_join_rules_and_freed_slot_alert(api: AsyncClient) -> None:
    club = await make_club(courts=1)
    booker = await quick_user()
    waiter_a = await quick_user()
    waiter_b = await quick_user()
    court = club["courts"][0]
    r = await book(api, booker["token"], {"courtId": str(court["_id"]), "slotStart": bh("22:00"), "payMode": "at_club"})
    bid = r.json()["id"]
    free_try = await api.post(
        "/api/v1/waitlist", json={"clubId": str(club["_id"]), "slotStart": bh("20:30")}, headers=auth(waiter_a["token"])
    )
    assert free_try.status_code == 409
    for w in (waiter_a, waiter_b):
        j = await api.post(
            "/api/v1/waitlist",
            json={"clubId": str(club["_id"]), "courtId": str(court["_id"]), "slotStart": bh("22:00")},
            headers=auth(w["token"]),
        )
        assert j.status_code == 201, j.text
    assert j.json()["waitingCount"] == 2
    dup = await api.post(
        "/api/v1/waitlist",
        json={"clubId": str(club["_id"]), "courtId": str(court["_id"]), "slotStart": bh("22:00")},
        headers=auth(waiter_a["token"]),
    )
    assert dup.status_code == 409
    mine = (await api.get("/api/v1/waitlist", headers=auth(waiter_a["token"]))).json()
    assert mine[0]["timeLabel"] == "22:00–23:30"

    cancel = await api.post(f"/api/v1/bookings/{bid}/cancel", json={}, headers=auth(booker["token"]))
    assert cancel.json()["waitlistNotified"] == 2
    for w in (waiter_a, waiter_b):
        n = await C.notifications().find_one({"userId": w["oid"], "type": "slot_freed"})
        assert n is not None
        assert "First to book gets it." in n["body"]
        # the deep link opens checkout (1f): court number, slot as UTC "Z"
        assert n["data"]["path"] == (
            f"/clubs/{club['slug']}/book?date={n['data']['businessDate']}"
            f"&slot={bh('22:00').replace(':', '%3A')}&court={court['number']}"
        )
    # first to book wins; the waiter's own entry is removed when they book
    win = await book(
        api, waiter_b["token"], {"courtId": str(court["_id"]), "slotStart": bh("22:00"), "payMode": "at_club"}
    )
    assert win.status_code == 201
    lose = await book(
        api, waiter_a["token"], {"courtId": str(court["_id"]), "slotStart": bh("22:00"), "payMode": "at_club"}
    )
    assert lose.status_code == 409
    assert await C.waitlist().count_documents({"userId": waiter_b["oid"]}) == 0
    leave = await api.delete(f"/api/v1/waitlist/{mine[0]['id']}", headers=auth(waiter_a["token"]))
    assert leave.status_code == 204


@pytest.mark.usefixtures("frozen")
async def test_user_search_and_recent_players(api: AsyncClient) -> None:
    s = await _invite_booking(api, mode="at_club", n_invitees=2)
    h = auth(s["booker"]["token"])
    ali = s["friends"][0]
    found = (await api.get(f"/api/v1/users/search?q={ali['doc']['username'][:5]}", headers=h)).json()
    assert ali["id"] in [u["userId"] for u in found]
    assert all("email" not in u for u in found)
    by_email = (await api.get(f"/api/v1/users/search?q={ali['doc']['email']}", headers=h)).json()
    assert [u["userId"] for u in by_email] == [ali["id"]]
    recent = (await api.get("/api/v1/me/recent-players", headers=h)).json()
    assert {u["userId"] for u in recent} == {f["id"] for f in s["friends"]}
