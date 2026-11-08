"""UC9 club settings: versioning (BR-92), schedule conflicts (BR-07), special days (BR-04), blocks (BR-08)."""

from collections.abc import Iterator
from datetime import datetime
from typing import Any

import pytest
import time_machine
from httpx import AsyncClient

from app.core.security import create_access_token
from app.db import collections as C
from tests.builders import add_waitlist, make_booking, make_club
from tests.factories import auth, quick_user
from tests.integration.test_bookings import NOW, THU, bh

pytestmark = pytest.mark.db

M = "/api/v1/manager"


@pytest.fixture
def frozen() -> Iterator[None]:
    with time_machine.travel(NOW, tick=False):
        yield


def fresh(user: dict[str, Any]) -> dict[str, str]:
    return auth(create_access_token(user["doc"]))


def at(hhmm: str) -> datetime:
    return datetime.fromisoformat(bh(hhmm).replace("Z", "+00:00"))


async def setup(with_booking: str | None = "20:30") -> dict[str, Any]:
    mgr = await quick_user(role="club_manager", name="Ziyad Manager")
    club = await make_club(courts=2, manager_id=mgr["oid"])
    await C.users().update_one({"_id": mgr["oid"]}, {"$set": {"clubId": club["_id"]}})
    mgr["doc"]["clubId"] = club["_id"]
    player = await quick_user(name="Ali Hasan")
    booking = None
    if with_booking:
        booking = await make_booking(
            club, club["courts"][0], at(with_booking), business_date=THU, booker_id=player["oid"]
        )
    return {"mgr": mgr, "club": club, "player": player, "booking": booking}


def days(first: str = "16:00", open_: str = "07:00", close: str = "01:00") -> list[dict[str, Any]]:
    return [{"day": d, "closed": False, "open": open_, "close": close, "firstSlot": first} for d in range(7)]


async def test_get_club_settings(api: AsyncClient, frozen: None) -> None:
    s = await setup(None)
    r = await api.get(f"{M}/club", headers=fresh(s["mgr"]))
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["version"] == 1
    assert len(body["courts"]) == 2
    assert body["priceBands"][0]["price"] == "12.000"
    assert len(body["weekPreview"]) == 7


async def test_players_and_other_managers_are_refused(api: AsyncClient, frozen: None) -> None:
    s = await setup(None)
    assert (await api.get(f"{M}/club", headers=fresh(s["player"]))).status_code == 403
    other = await quick_user(role="club_manager")
    assert (await api.get(f"{M}/club", headers=fresh(other))).status_code == 403
    r = await api.patch(
        f"{M}/courts/{s['club']['courts'][0]['_id']}", json={"version": 1, "name": "X"}, headers=fresh(other)
    )
    assert r.status_code == 403


async def test_stale_version_is_rejected_with_latest(api: AsyncClient, frozen: None) -> None:
    s = await setup(None)
    h = fresh(s["mgr"])
    bands = [{"days": list(range(7)), "from": "00:00", "price": "11.000"}]
    r = await api.put(f"{M}/club/pricing", json={"version": 1, "priceBands": bands}, headers=h)
    assert r.status_code == 200, r.text
    assert r.json()["version"] == 2
    assert r.json()["priceBands"][0]["price"] == "11.000"
    r = await api.put(f"{M}/club/pricing", json={"version": 1, "priceBands": bands}, headers=h)
    assert r.status_code == 409
    err = r.json()["error"]
    assert err["code"] == "VERSION_CONFLICT"
    assert err["details"]["latest"]["version"] == 2
    assert await C.audit_logs().count_documents({"action": "pricing.update"}) == 1


async def test_profile_patch_and_cr_lock(api: AsyncClient, frozen: None) -> None:
    s = await setup(None)
    h = fresh(s["mgr"])
    r = await api.patch(
        f"{M}/club", json={"version": 1, "cancellationDeadlineHours": 12, "contactPhone": "+97317111111"}, headers=h
    )
    assert r.status_code == 200, r.text
    assert r.json()["cancellationDeadlineHours"] == 12
    assert r.json()["contact"]["phone"] == "+97317111111"
    r = await api.patch(f"{M}/club", json={"version": 2, "crNumber": "NEW-CR"}, headers=h)
    assert r.status_code == 403
    r = await api.patch(f"{M}/club", json={"version": 2, "$where": 1}, headers=h)
    assert r.status_code in (400, 422)


async def test_schedule_change_lists_then_cancels_off_grid_bookings(api: AsyncClient, frozen: None) -> None:
    s = await setup("20:30")
    h = fresh(s["mgr"])
    body = {"version": 1, "weeklySchedule": days(first="16:30")}
    r = await api.put(f"{M}/club/schedule", json=body, headers=h)
    assert r.status_code == 409
    err = r.json()["error"]
    assert err["code"] == "SCHEDULE_CONFLICT"
    assert [b["code"] for b in err["details"]["bookings"]] == [s["booking"]["code"]]
    assert (await C.bookings().find_one({"_id": s["booking"]["_id"]}))["status"] == "confirmed"

    r = await api.put(f"{M}/club/schedule", json=body | {"cancelConflicts": True}, headers=h)
    assert r.status_code == 200, r.text
    assert r.json()["weeklySchedule"][4]["firstSlot"] == "16:30"
    b = await C.bookings().find_one({"_id": s["booking"]["_id"]})
    assert b["status"] == "cancelled"
    assert b["cancelledByRole"] == "club_manager"
    assert not b["lateCancellation"]
    assert await C.notifications().count_documents({"userId": s["player"]["oid"]}) >= 1


async def test_schedule_validation(api: AsyncClient, frozen: None) -> None:
    s = await setup(None)
    bad = days(first="06:00")
    r = await api.put(f"{M}/club/schedule", json={"version": 1, "weeklySchedule": bad}, headers=fresh(s["mgr"]))
    assert r.status_code == 422
    six = days()[:6]
    r = await api.put(f"{M}/club/schedule", json={"version": 1, "weeklySchedule": six}, headers=fresh(s["mgr"]))
    assert r.status_code == 422


async def test_special_closed_day_conflicts_and_overlap(api: AsyncClient, frozen: None) -> None:
    s = await setup("20:30")
    h = fresh(s["mgr"])
    sp = {"label": "National Day", "fromDate": THU, "toDate": THU, "closed": True, "version": 1}
    r = await api.post(f"{M}/club/special-schedules", json=sp, headers=h)
    assert r.status_code == 409
    assert r.json()["error"]["code"] == "SCHEDULE_CONFLICT"
    r = await api.post(f"{M}/club/special-schedules", json=sp | {"cancelConflicts": True}, headers=h)
    assert r.status_code == 201, r.text
    specials = r.json()["specialSchedules"]
    assert specials[0]["label"] == "National Day"
    r = await api.get(f"/api/v1/clubs/{s['club']['slug']}/availability", params={"date": THU})
    assert r.status_code == 200
    r = await api.post(f"{M}/club/special-schedules", json=sp | {"label": "Again", "version": 2}, headers=h)
    assert r.status_code == 409
    assert r.json()["error"]["code"] == "CONFLICT"
    r = await api.delete(f"{M}/club/special-schedules/{specials[0]['id']}", params={"version": 2}, headers=h)
    assert r.status_code == 200
    assert r.json()["specialSchedules"] == []


async def test_block_lists_then_cancels_affected_and_unblock_notifies_waitlist(api: AsyncClient, frozen: None) -> None:
    s = await setup("20:30")
    h = fresh(s["mgr"])
    court = s["club"]["courts"][0]["_id"]
    block = {"from": bh("19:00"), "to": bh("22:00"), "reason": "Glass repair"}
    r = await api.post(f"{M}/courts/{court}/blocks", json=block, headers=h)
    assert r.status_code == 409
    assert r.json()["error"]["details"]["bookings"][0]["courtNumber"] == 1
    r = await api.post(f"{M}/courts/{court}/blocks", json=block | {"cancelAffected": True}, headers=h)
    assert r.status_code == 201, r.text
    assert r.json()["cancelled"] == 1
    block_id = r.json()["block"]["id"]
    assert (await C.bookings().find_one({"_id": s["booking"]["_id"]}))["status"] == "cancelled"

    await add_waitlist(s["club"], at("19:00"), THU, 2)
    r = await api.delete(f"{M}/courts/{court}/blocks/{block_id}", headers=h)
    assert r.status_code == 204
    assert await C.notifications().count_documents({"type": "slot_freed"}) == 2
    assert (await C.courts().find_one({"_id": court}))["blocks"] == []


async def test_courts_create_and_deactivate_with_conflict(api: AsyncClient, frozen: None) -> None:
    s = await setup("20:30")
    h = fresh(s["mgr"])
    r = await api.post(f"{M}/courts", json={"name": "Court 3", "type": "outdoor", "surface": "Turf"}, headers=h)
    assert r.status_code == 201
    assert r.json()["number"] == 3
    court = s["club"]["courts"][0]["_id"]
    r = await api.patch(f"{M}/courts/{court}", json={"version": 1, "isActive": False}, headers=h)
    assert r.status_code == 409
    assert r.json()["error"]["code"] == "SCHEDULE_CONFLICT"
    r = await api.patch(
        f"{M}/courts/{court}", json={"version": 1, "isActive": False, "cancelConflicts": True}, headers=h
    )
    assert r.status_code == 200
    assert r.json()["isActive"] is False
    assert r.json()["version"] == 2
    r = await api.patch(f"{M}/courts/{court}", json={"version": 1, "name": "Stale"}, headers=h)
    assert r.status_code == 409
    assert r.json()["error"]["code"] == "VERSION_CONFLICT"
    listed = (await api.get(f"{M}/courts", headers=h)).json()
    assert [c["number"] for c in listed] == [1, 2, 3]


async def test_resubmit_only_when_rejected(api: AsyncClient, frozen: None) -> None:
    s = await setup(None)
    h = fresh(s["mgr"])
    assert (await api.post(f"{M}/club/resubmit", headers=h)).status_code == 409
    await C.clubs().update_one({"_id": s["club"]["_id"]}, {"$set": {"status": "rejected"}})
    r = await api.post(f"{M}/club/resubmit", headers=h)
    assert r.status_code == 200
    assert r.json()["status"] == "pending"
