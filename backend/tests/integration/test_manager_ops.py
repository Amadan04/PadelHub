"""UC10 manager operations: Today (BR-93), status changes (BR-37), walk-ins (BR-94), no-show flags (BR-95),
club cancellation (BR-51/52), reports and CSV (BR-96)."""

from collections.abc import Iterator
from datetime import timedelta

import pytest
import time_machine
from httpx import AsyncClient

from app.db import collections as C
from tests.builders import make_booking
from tests.factories import quick_user
from tests.integration.test_bookings import NOW, THU
from tests.integration.test_manager_settings import M, at, fresh, setup

pytestmark = pytest.mark.db


@pytest.fixture
def frozen() -> Iterator[None]:
    with time_machine.travel(NOW, tick=False):
        yield


async def test_today_grid_kpis_and_labels(api: AsyncClient, frozen: None) -> None:
    s = await setup("20:30")
    await C.bookings().update_one(
        {"_id": s["booking"]["_id"]},
        {"$set": {"players.0.name": "Ahmed Khalil"}},
    )
    r = await api.get(f"{M}/today", params={"date": THU}, headers=fresh(s["mgr"]))
    assert r.status_code == 200, r.text
    t = r.json()
    assert t["dateLabel"] == "Thu 12 Nov"
    assert [c["number"] for c in t["courts"]] == [1, 2]
    j = [x["label"] for x in t["slots"]].index("20:30")
    cell = t["cells"][0][j]
    assert cell == {
        "kind": "booking",
        "bookingId": str(s["booking"]["_id"]),
        "label": "Ahmed K.",
        "status": "booked",
        "statusLabel": "Booked",
        "flagged": False,
    }
    assert t["cells"][1][j] == {"kind": "free"}
    assert t["kpis"] == {"bookings": 1, "checkedIn": 0, "completed": 0, "noShows": 0}
    assert t["inPlay"] == []


async def test_today_is_manager_only_and_scoped_to_own_club(api: AsyncClient, frozen: None) -> None:
    s = await setup("20:30")
    player = await quick_user()
    assert (await api.get(f"{M}/today", headers=fresh(player))).status_code == 403
    other = await setup(None)
    r = await api.get(f"{M}/bookings/{s['booking']['_id']}", headers=fresh(other["mgr"]))
    assert r.status_code == 404


async def test_check_in_window_then_complete_and_no_show_swaps(api: AsyncClient) -> None:
    s = await setup("20:30")
    bid = s["booking"]["_id"]
    url = f"{M}/bookings/{bid}/status"
    with time_machine.travel(at("19:30"), tick=False):  # an hour before: too early
        r = await api.post(url, json={"action": "check_in"}, headers=fresh(s["mgr"]))
        assert r.status_code == 409
        assert r.json()["error"]["code"] == "INVALID_STATUS_CHANGE"
    with time_machine.travel(at("20:05"), tick=False):  # 25 min before: allowed
        r = await api.post(url, json={"action": "check_in"}, headers=fresh(s["mgr"]))
        assert r.status_code == 200, r.text
        assert r.json()["status"] == "checked_in"
        assert "undo" in r.json()["actions"]
    with time_machine.travel(at("20:45"), tick=False):
        t = (await api.get(f"{M}/today", params={"date": THU}, headers=fresh(s["mgr"]))).json()
        assert t["inPlay"] == [1]
        assert t["kpis"]["checkedIn"] == 1
        r = await api.post(url, json={"action": "complete"}, headers=fresh(s["mgr"]))
        assert r.json()["status"] == "completed"
    # completed <-> no_show for 7 days after the slot
    with time_machine.travel(at("20:30") + timedelta(days=6), tick=False):
        r = await api.post(url, json={"action": "no_show"}, headers=fresh(s["mgr"]))
        assert r.status_code == 200, r.text
        assert r.json()["status"] == "no_show"
    with time_machine.travel(at("20:30") + timedelta(days=8), tick=False):
        r = await api.post(url, json={"action": "complete"}, headers=fresh(s["mgr"]))
        assert r.status_code == 409
    assert await C.audit_logs().count_documents({"documentId": bid, "action": {"$regex": "^booking\\."}}) == 3


async def test_walk_in_ignores_daily_limit_but_not_the_guard(api: AsyncClient, frozen: None) -> None:
    s = await setup("20:30")
    h = fresh(s["mgr"])
    court = str(s["club"]["courts"][0]["_id"])
    body = {"courtId": court, "slotStart": at("22:00").isoformat().replace("+00:00", "Z")}
    r = await api.post(
        f"{M}/bookings", json={**body, "walkIn": {"name": "Hamad", "phone": "+973 3999 1234"}}, headers=h
    )
    assert r.status_code == 201, r.text
    w = r.json()
    assert w["label"] == "Walk-in · Hamad"
    assert w["players"][0] == {"name": "Hamad", "phone": "+97339991234", "role": "walk_in", "flagged": False}
    doc = await C.bookings().find_one({"code": w["code"]})
    assert doc is not None
    assert (doc["bookerId"], doc["payMode"], doc["source"]) == (None, "at_club", "walk_in")
    # same court and slot again -> taken
    r = await api.post(f"{M}/bookings", json={**body, "walkIn": {"name": "Saleh"}, "source": "phone"}, headers=h)
    assert r.status_code == 409
    assert r.json()["error"]["code"] == "SLOT_TAKEN"
    # off-grid time
    off = {"courtId": court, "slotStart": at("21:00").isoformat().replace("+00:00", "Z"), "walkIn": {"name": "Saleh"}}
    r = await api.post(f"{M}/bookings", json=off, headers=h)
    assert r.status_code == 422
    # a court of another club is invisible
    other = await setup(None)
    foreign = {**body, "courtId": str(other["club"]["courts"][1]["_id"]), "walkIn": {"name": "X Y"}}
    assert (await api.post(f"{M}/bookings", json=foreign, headers=h)).status_code == 404


async def test_no_show_flag_after_three_in_sixty_days(api: AsyncClient, frozen: None) -> None:
    s = await setup(None)
    khalid = await quick_user(name="Khalid Ahmed")
    court = s["club"]["courts"][0]
    for days_ago in (5, 20, 40):
        start = at("20:30") - timedelta(days=days_ago)
        b = await make_booking(
            s["club"],
            court,
            start,
            business_date=(start + timedelta(hours=3)).date().isoformat(),
            booker_id=khalid["oid"],
            status="no_show",
        )
        await C.bookings().update_one({"_id": b["_id"]}, {"$set": {"players.0.name": "Khalid Ahmed"}})
    old = at("20:30") - timedelta(days=70)
    await make_booking(s["club"], court, old, business_date="2026-09-03", booker_id=khalid["oid"], status="no_show")
    future = await make_booking(s["club"], court, at("22:00"), business_date=THU, booker_id=khalid["oid"])

    flags = (await api.get(f"{M}/flags", headers=fresh(s["mgr"]))).json()
    assert len(flags) == 1
    assert flags[0]["message"] == "Khalid A. has 3 no-shows in the last 60 days."
    t = (await api.get(f"{M}/today", params={"date": THU}, headers=fresh(s["mgr"]))).json()
    j = [x["label"] for x in t["slots"]].index("22:00")
    assert t["cells"][0][j]["flagged"] is True
    assert t["cells"][0][j]["bookingId"] == str(future["_id"])


async def test_club_cancel_needs_a_reason_and_is_never_late(api: AsyncClient) -> None:
    s = await setup("20:30")
    url = f"{M}/bookings/{s['booking']['_id']}/cancel"
    with time_machine.travel(at("19:00"), tick=False):  # inside the 6 h player deadline
        assert (await api.post(url, json={}, headers=fresh(s["mgr"]))).status_code == 422
        r = await api.post(url, json={"reason": "Court lights broken"}, headers=fresh(s["mgr"]))
        assert r.status_code == 200, r.text
        assert r.json()["late"] is False
    b = await C.bookings().find_one({"_id": s["booking"]["_id"]})
    assert b is not None
    assert (b["status"], b["cancelledByRole"], b["cancelReason"]) == (
        "cancelled",
        "club_manager",
        "Court lights broken",
    )


async def test_reports_week_kpis_deltas_and_csv(api: AsyncClient, frozen: None) -> None:
    s = await setup(None)
    c1, c2 = s["club"]["courts"]
    # this week (Sun 8 - Sat 14 Nov): 2 completed, 1 no-show, 1 cancelled; last week: 1 completed
    for court, hhmm, status in ((c1, "20:30", "completed"), (c1, "22:00", "completed"), (c2, "20:30", "no_show")):
        start = at(hhmm) - timedelta(days=2)
        await make_booking(s["club"], court, start, business_date="2026-11-10", status=status, price=14000)
    await make_booking(s["club"], c2, at("22:00"), business_date=THU, status="cancelled")
    await make_booking(
        s["club"], c1, at("20:30") - timedelta(days=7), business_date="2026-11-05", status="completed", price=12000
    )
    r = await api.get(f"{M}/reports", headers=fresh(s["mgr"]))
    assert r.status_code == 200, r.text
    rep = r.json()
    assert (rep["from"], rep["to"], rep["isWeek"]) == ("2026-11-08", "2026-11-14", True)
    assert rep["label"] == "Week 46 · 8–14 Nov"
    assert rep["kpis"]["bookings"] == 3
    assert rep["kpis"]["noShowRate"] == 33.3
    assert rep["kpis"]["revenue"] == "28.000"
    assert rep["deltas"]["bookings"] == 2
    assert rep["deltas"]["revenue"] == "16.000"
    peak = {p["time"]: p for p in rep["peakHours"]}
    assert peak["20:30"]["bookings"] == 2
    assert [c["label"] for c in rep["occupancyByCourt"]] == ["Court 1", "Court 2"]
    assert rep["occupancyByCourt"][0]["pct"] > rep["occupancyByCourt"][1]["pct"]
    assert rep["csvName"] == f"{s['club']['slug']}-report-week-46.csv"

    r = await api.get(f"{M}/reports.csv", headers=fresh(s["mgr"]))
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/csv")
    assert "week-46.csv" in r.headers["content-disposition"]
    lines = r.text.strip().split("\n")
    assert lines[0].startswith("code,date,start,end,court,status")
    assert len(lines) == 1 + 4  # every booking of the week, cancelled included


async def test_reports_validate_range(api: AsyncClient, frozen: None) -> None:
    s = await setup(None)
    h = fresh(s["mgr"])
    assert (
        await api.get(f"{M}/reports", params={"from": "2026-11-10", "to": "2026-11-01"}, headers=h)
    ).status_code == 422
    assert (
        await api.get(f"{M}/reports", params={"from": "2026-01-01", "to": "2026-11-01"}, headers=h)
    ).status_code == 422
    r = await api.get(f"{M}/reports", params={"from": "2026-11-01", "to": "2026-11-03"}, headers=h)
    assert r.json()["csvName"].endswith("-report-2026-11-01_2026-11-03.csv")


async def test_csv_neutralises_formulas(api: AsyncClient, frozen: None) -> None:
    s = await setup(None)
    r = await api.post(
        f"{M}/bookings",
        json={
            "courtId": str(s["club"]["courts"][0]["_id"]),
            "slotStart": at("22:00").isoformat().replace("+00:00", "Z"),
            "walkIn": {"name": "=HYPERLINK(1)"},
        },
        headers=fresh(s["mgr"]),
    )
    assert r.status_code == 201, r.text
    text = (await api.get(f"{M}/reports.csv", headers=fresh(s["mgr"]))).text
    assert "'=HYPERLINK(1)" in text


async def test_phones_only_reach_the_booking_club_and_admins(api: AsyncClient, frozen: None) -> None:
    """D15 / NFR11: a player's phone shows to managers of the club they booked at and to admins, never to players."""
    s = await setup("20:30")
    bid = str(s["booking"]["_id"])
    phone = s["player"]["doc"]["phone"]

    own = (await api.get(f"/api/v1/bookings/{bid}", headers=fresh(s["player"]))).json()
    assert all(p.get("phone") is None for p in own["players"])

    other = await quick_user()
    found = (
        await api.get("/api/v1/users/search", params={"q": s["player"]["doc"]["email"]}, headers=fresh(other))
    ).json()
    assert found
    assert all("phone" not in u and "email" not in u for u in found)

    mgr = (await api.get(f"{M}/bookings/{bid}", headers=fresh(s["mgr"]))).json()
    assert mgr["players"][0]["phone"] == phone
    stranger = await setup(None)
    assert (await api.get(f"{M}/bookings/{bid}", headers=fresh(stranger["mgr"]))).status_code == 404

    admin = await quick_user(role="admin")
    seen = (await api.get(f"/api/v1/bookings/{bid}", headers=fresh(admin))).json()
    assert seen["players"][0]["phone"] == phone
