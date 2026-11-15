import asyncio
import uuid
from collections.abc import Iterator
from datetime import UTC, date, datetime, timedelta
from typing import Any

import pytest
import time_machine
from httpx import AsyncClient

from app.core.money import fils_from_decimal
from app.db import collections as C
from app.services import email
from tests.builders import make_club
from tests.factories import auth, quick_user

pytestmark = pytest.mark.db

THU = "2026-11-12"
NOW = datetime(2026, 11, 12, 7, 0, tzinfo=UTC)  # 10:00 Bahrain


def bh(hhmm: str, day: str = THU) -> str:
    h, m = map(int, hhmm.split(":"))
    d = date.fromisoformat(day)
    dt = datetime(d.year, d.month, d.day, tzinfo=UTC) + timedelta(hours=h - 3, minutes=m)
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


@pytest.fixture
def frozen() -> Iterator[None]:
    with time_machine.travel(NOW, tick=False):
        yield


async def card(api: AsyncClient, token: str, number: str = "4242 4242 4242 4242") -> str:
    r = await api.post(
        "/api/v1/payments/tokens",
        json={"number": number, "expMonth": 12, "expYear": 2030, "cvc": "123", "name": "H H"},
        headers=auth(token),
    )
    assert r.status_code == 200, r.text
    return str(r.json()["token"])


async def book(api: AsyncClient, token: str, body: dict[str, Any], key: str | None = None) -> Any:
    headers = auth(token) | {"Idempotency-Key": key or uuid.uuid4().hex}
    return await api.post("/api/v1/bookings", json=body, headers=headers)


@pytest.mark.usefixtures("frozen")
async def test_book_pay_at_club(api: AsyncClient) -> None:
    club = await make_club(name="Juffair Smash Arena", courts=3)
    u = await quick_user(name="Hussain Humood")
    court = club["courts"][1]
    r = await book(api, u["token"], {"courtId": str(court["_id"]), "slotStart": bh("19:00"), "payMode": "at_club"})
    assert r.status_code == 201, r.text
    b = r.json()
    assert b["code"].startswith("PH-")
    assert b["price"] == "12.000"
    assert b["court"]["number"] == 2
    assert b["timeLabel"] == "19:00–20:30"
    assert b["whenLabel"] == "Thu 12 Nov, 19:00"
    assert b["players"][0]["owesFils"] == 12000
    assert b["myRole"] == "booker"
    assert b["canCancel"] is True
    assert await C.payments().count_documents({}) == 0
    notes = [n async for n in C.notifications().find({"userId": u["oid"]})]
    assert [n["type"] for n in notes] == ["booking_confirmed"]
    assert await C.audit_logs().count_documents({"action": "booking.create"}) == 1
    avail = (await api.get(f"/api/v1/clubs/{club['slug']}/availability?date={THU}", headers=auth(u["token"]))).json()
    assert avail["cells"][1][2]["status"] == "mine"


@pytest.mark.usefixtures("frozen")
async def test_share_card_with_invitees_splits_and_charges_booker_share(api: AsyncClient) -> None:
    club = await make_club(courts=2)
    u = await quick_user(name="Hussain Humood")
    ali = await quick_user(name="Ali Hasan")
    maryam = await quick_user(name="Maryam Nasser")
    tok = await card(api, u["token"])
    body = {
        "courtId": str(club["courts"][0]["_id"]),
        "slotStart": bh("20:30"),  # peak: 14.000
        "payMode": "share_card",
        "cardToken": tok,
        "invitees": [{"userId": ali["id"]}, {"userId": maryam["id"]}],
    }
    r = await book(api, u["token"], body)
    assert r.status_code == 201, r.text
    b = r.json()
    assert [p["shareFils"] for p in b["players"]] == [4668, 4666, 4666]
    assert [p["inviteStatus"] for p in b["players"]] == ["accepted", "pending", "pending"]
    assert b["players"][0]["paid"] is True
    assert b["players"][0]["paidMethod"] == "card"
    assert b["owedTotalFils"] == 9332
    pay = await C.payments().find_one({})
    assert pay is not None
    assert fils_from_decimal(pay["amount"]) == 4668
    assert pay["card"] == {"brand": "visa", "last4": "4242"}
    invite = await C.notifications().find_one({"userId": ali["oid"]})
    assert invite is not None
    assert invite["type"] == "invite_received"
    assert invite["title"] == "Hussain invited you to play"
    assert "your share BHD 4.666" in invite["body"]


@pytest.mark.usefixtures("frozen")
async def test_full_card_covers_everyone_and_email_invite(api: AsyncClient) -> None:
    club = await make_club(courts=1)
    u = await quick_user(name="Hussain Humood")
    tok = await card(api, u["token"])
    email.outbox.clear()
    r = await book(
        api,
        u["token"],
        {
            "courtId": str(club["courts"][0]["_id"]),
            "slotStart": bh("16:00"),
            "payMode": "full_card",
            "cardToken": tok,
            "invitees": [{"email": "newfriend@example.com"}],
        },
    )
    assert r.status_code == 201, r.text
    b = r.json()
    assert b["owedTotalFils"] == 0
    assert b["players"][1]["coveredByBooker"] is True
    assert b["players"][1]["userId"] is None
    sent = [m for m in email.outbox if m.to == "newfriend@example.com"]
    assert sent
    assert "/invite/" in sent[0].text
    assert "paid by Hussain" in sent[0].text


@pytest.mark.usefixtures("frozen")
async def test_declined_card_rolls_everything_back(api: AsyncClient) -> None:
    club = await make_club(courts=1)
    u = await quick_user()
    tok = await card(api, u["token"], "4000 0000 0000 0002")
    r = await book(
        api,
        u["token"],
        {
            "courtId": str(club["courts"][0]["_id"]),
            "slotStart": bh("19:00"),
            "payMode": "full_card",
            "cardToken": tok,
        },
    )
    assert r.status_code == 402
    assert r.json()["error"]["code"] == "CARD_DECLINED"
    for col in (C.bookings(), C.payments(), C.notifications(), C.day_counters(), C.audit_logs()):
        assert await col.count_documents({}) == 0


@pytest.mark.usefixtures("frozen")
async def test_slot_taken_returns_alternatives_and_charges_nothing(api: AsyncClient) -> None:
    club = await make_club(courts=1)
    a = await quick_user()
    b = await quick_user()
    court = str(club["courts"][0]["_id"])
    assert (
        await book(api, a["token"], {"courtId": court, "slotStart": bh("22:00"), "payMode": "at_club"})
    ).status_code == 201
    tok = await card(api, b["token"])
    r = await book(
        api,
        b["token"],
        {"courtId": court, "slotStart": bh("22:00"), "payMode": "full_card", "cardToken": tok},
    )
    assert r.status_code == 409
    err = r.json()["error"]
    assert err["code"] == "SLOT_TAKEN"
    assert err["details"]["alternatives"]["sameClub"][0]["start"] == bh("23:30")
    assert await C.payments().count_documents({}) == 0


@pytest.mark.usefixtures("frozen")
async def test_daily_limit_two_per_day(api: AsyncClient) -> None:
    club = await make_club(courts=1)
    u = await quick_user()
    court = str(club["courts"][0]["_id"])
    for t in ("16:00", "17:30"):
        assert (
            await book(api, u["token"], {"courtId": court, "slotStart": bh(t), "payMode": "at_club"})
        ).status_code == 201
    r = await book(api, u["token"], {"courtId": court, "slotStart": bh("19:00"), "payMode": "at_club"})
    assert r.status_code == 409
    assert r.json()["error"]["code"] == "DAILY_LIMIT"
    other_day = await book(
        api, u["token"], {"courtId": court, "slotStart": bh("19:00", "2026-11-13"), "payMode": "at_club"}
    )
    assert other_day.status_code == 201


@pytest.mark.usefixtures("frozen")
@pytest.mark.parametrize(
    ("start", "reason"),
    [
        ("2026-11-12T04:00:00Z", "past"),  # 07:00 Bahrain, already over
        ("2026-11-12T13:15:00Z", "off_grid"),
        ("2026-12-10T13:00:00Z", "beyond_horizon"),
    ],
)
async def test_not_bookable_reasons(api: AsyncClient, start: str, reason: str) -> None:
    club = await make_club(
        courts=1,
        schedule=[
            {"day": d, "closed": False, "open": "07:00", "close": "01:00", "firstSlot": "07:00"} for d in range(7)
        ],
    )
    u = await quick_user()
    r = await book(
        api, u["token"], {"courtId": str(club["courts"][0]["_id"]), "slotStart": start, "payMode": "at_club"}
    )
    assert r.status_code == 422, r.text
    assert r.json()["error"]["details"]["reason"] == reason


@pytest.mark.usefixtures("frozen")
async def test_unverified_and_manager_cannot_book(api: AsyncClient) -> None:
    club = await make_club(courts=1)
    body = {"courtId": str(club["courts"][0]["_id"]), "slotStart": bh("19:00"), "payMode": "at_club"}
    unverified = await quick_user(verified=False)
    r = await book(api, unverified["token"], body)
    assert r.status_code == 403
    assert r.json()["error"]["code"] == "EMAIL_NOT_VERIFIED"
    mgr = await quick_user(role="club_manager")
    assert (await book(api, mgr["token"], body)).status_code == 403
    assert (await api.post("/api/v1/bookings", json=body)).status_code == 401


@pytest.mark.usefixtures("frozen")
async def test_idempotency_replays_and_rejects_mismatch(api: AsyncClient) -> None:
    club = await make_club(courts=2)
    u = await quick_user()
    tok = await card(api, u["token"])
    body = {
        "courtId": str(club["courts"][0]["_id"]),
        "slotStart": bh("19:00"),
        "payMode": "full_card",
        "cardToken": tok,
    }
    first = await book(api, u["token"], body, key="key-12345678")
    again = await book(api, u["token"], body, key="key-12345678")
    assert first.status_code == again.status_code == 201
    assert first.json()["id"] == again.json()["id"]
    assert again.headers.get("idempotent-replay") == "true"
    assert await C.payments().count_documents({}) == 1
    other = dict(body, courtId=str(club["courts"][1]["_id"]))
    assert (await book(api, u["token"], other, key="key-12345678")).status_code == 422
    missing = await api.post("/api/v1/bookings", json=body, headers=auth(u["token"]))
    assert missing.status_code == 400


@pytest.mark.usefixtures("frozen")
async def test_parallel_duplicates_with_one_key_get_the_same_booking(api: AsyncClient) -> None:
    """A double tap sends the same key twice at once: both get the 201, never SLOT_TAKEN for their own booking."""
    club = await make_club(courts=1)
    u = await quick_user()
    tok = await card(api, u["token"])
    body = {
        "courtId": str(club["courts"][0]["_id"]),
        "slotStart": bh("19:00"),
        "payMode": "full_card",
        "cardToken": tok,
    }
    responses = await asyncio.gather(*(book(api, u["token"], body, key="double-tap-1234") for _ in range(4)))
    assert [r.status_code for r in responses] == [201] * 4, [r.text for r in responses]
    assert len({r.json()["id"] for r in responses}) == 1
    assert sum(r.headers.get("idempotent-replay") == "true" for r in responses) == 3
    assert await C.bookings().count_documents({}) == 1
    assert await C.payments().count_documents({}) == 1


@pytest.mark.usefixtures("frozen")
async def test_key_is_released_when_the_request_fails_on_the_server(api: AsyncClient) -> None:
    from app.services import idempotency

    u = await quick_user()
    user_id = (await C.users().find_one({}))["_id"]  # type: ignore[index]

    async def boom() -> tuple[int, Any]:
        raise RuntimeError("database went away")

    async def ok() -> tuple[int, Any]:
        return 201, {"ok": True}

    with pytest.raises(RuntimeError):
        await idempotency.run(user_id, "retry-key-123", {"a": 1}, boom)
    assert await C.idempotency().count_documents({}) == 0  # released: the retry runs again
    retried = await idempotency.run(user_id, "retry-key-123", {"a": 1}, ok)
    assert retried.status_code == 201
    assert u["token"]


@pytest.mark.usefixtures("frozen")
async def test_invitee_validation(api: AsyncClient) -> None:
    club = await make_club(courts=1)
    u = await quick_user()
    court = str(club["courts"][0]["_id"])
    self_invite = await book(
        api,
        u["token"],
        {"courtId": court, "slotStart": bh("19:00"), "payMode": "at_club", "invitees": [{"userId": u["id"]}]},
    )
    assert self_invite.status_code == 422
    four = [{"email": f"x{i}@example.com"} for i in range(4)]
    too_many = await book(
        api, u["token"], {"courtId": court, "slotStart": bh("19:00"), "payMode": "at_club", "invitees": four}
    )
    assert too_many.status_code == 422


@pytest.mark.usefixtures("frozen")
async def test_view_list_share_ics_and_public_link(api: AsyncClient) -> None:
    club = await make_club(name="Juffair Smash Arena", courts=2)
    u = await quick_user(name="Hussain Humood")
    stranger = await quick_user()
    r = await book(
        api,
        u["token"],
        {"courtId": str(club["courts"][1]["_id"]), "slotStart": bh("19:00"), "payMode": "at_club"},
    )
    bid = r.json()["id"]
    code = r.json()["code"]
    assert (await api.get(f"/api/v1/bookings/{bid}", headers=auth(stranger["token"]))).status_code == 404
    up = (await api.get("/api/v1/bookings?scope=upcoming", headers=auth(u["token"]))).json()
    assert [b["id"] for b in up["items"]] == [bid]
    assert (await api.get("/api/v1/bookings?scope=past", headers=auth(u["token"]))).json()["items"] == []
    share = (await api.get(f"/api/v1/bookings/{bid}/share", headers=auth(u["token"]))).json()
    assert share["text"].startswith("Padel at Juffair Smash Arena\nCourt 2 · Thu 12 Nov · 19:00–20:30\n")
    assert share["waUrl"].startswith("https://wa.me/?text=Padel%20at%20Juffair")
    ics = await api.get(f"/api/v1/bookings/{bid}/calendar.ics", headers=auth(u["token"]))
    assert ics.headers["content-type"].startswith("text/calendar")
    assert "DTSTART:20261112T160000Z" in ics.text
    assert f"UID:{code}@padelhub" in ics.text
    pub = (await api.get(f"/api/v1/b/{code}")).json()
    assert pub["bookingId"] is None
    assert pub["clubName"] == "Juffair Smash Arena"
    mine = (await api.get(f"/api/v1/b/{code}", headers=auth(u["token"]))).json()
    assert mine["bookingId"] == bid
