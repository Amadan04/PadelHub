"""No write skew between a booking and a maintenance block or schedule change (P-38).

Each test lets the other operation commit at the worst moment for the one under test. Before P-38 both
operations succeeded: a confirmed booking inside a maintenance block, or on a day that was just closed.
"""

from typing import Any

import pytest
from httpx import AsyncClient

from app.db import collections as C
from app.services import bookings as booking_service
from app.services import manager_ops, manager_settings
from tests.integration.test_bookings import THU, bh, book
from tests.integration.test_manager_settings import M, fresh, setup

pytestmark = [pytest.mark.db, pytest.mark.usefixtures("frozen")]

from tests.integration.test_manager_settings import frozen  # noqa: E402,F401  (fixture)


def booking_body(court: Any, hhmm: str = "20:30") -> dict[str, Any]:
    return {"courtId": str(court), "slotStart": bh(hhmm), "payMode": "at_club"}


async def test_a_block_committed_while_a_booking_is_being_made_refuses_the_booking(
    api: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    s = await setup(with_booking=None)
    court = s["club"]["courts"][0]["_id"]
    real = booking_service.resolve_invitees
    done: dict[str, int] = {}

    async def block_first(*args: Any, **kwargs: Any) -> Any:
        # the booking has already checked the court (no block yet); the manager's block commits now
        r = await api.post(
            f"{M}/courts/{court}/blocks",
            json={"from": bh("19:00"), "to": bh("22:00"), "reason": "Glass repair"},
            headers=fresh(s["mgr"]),
        )
        done["block"] = r.status_code
        return await real(*args, **kwargs)

    monkeypatch.setattr(booking_service, "resolve_invitees", block_first)
    r = await book(api, s["player"]["token"], booking_body(court))
    assert done["block"] == 201
    assert r.status_code == 422, r.text
    assert r.json()["error"]["details"]["reason"] == "blocked"
    assert await C.bookings().count_documents({"status": "confirmed"}) == 0


async def test_a_closed_special_day_committed_while_a_booking_is_being_made_refuses_the_booking(
    api: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    s = await setup(with_booking=None)
    court = s["club"]["courts"][0]["_id"]
    real = booking_service.resolve_invitees
    done: dict[str, int] = {}

    async def close_day_first(*args: Any, **kwargs: Any) -> Any:
        sp = {"label": "National Day", "fromDate": THU, "toDate": THU, "closed": True, "version": 1}
        done["special"] = (await api.post(f"{M}/club/special-schedules", json=sp, headers=fresh(s["mgr"]))).status_code
        return await real(*args, **kwargs)

    monkeypatch.setattr(booking_service, "resolve_invitees", close_day_first)
    r = await book(api, s["player"]["token"], booking_body(court))
    assert done["special"] == 201
    assert r.status_code == 422, r.text
    assert await C.bookings().count_documents({"status": "confirmed"}) == 0


async def test_a_booking_committed_while_a_block_is_being_added_is_seen_by_the_block(
    api: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    s = await setup(with_booking=None)
    court = s["club"]["courts"][0]["_id"]
    real = manager_settings._future_bookings
    calls: dict[str, Any] = {"n": 0}

    async def booking_lands_after_the_read(*args: Any, **kwargs: Any) -> Any:
        calls["n"] += 1
        seen = await real(*args, **kwargs)  # the block's transaction has read "no bookings affected"
        if calls["n"] == 1:
            calls["booking"] = (await book(api, s["player"]["token"], booking_body(court))).status_code
        return seen

    monkeypatch.setattr(manager_settings, "_future_bookings", booking_lands_after_the_read)
    r = await api.post(
        f"{M}/courts/{court}/blocks",
        json={"from": bh("19:00"), "to": bh("22:00"), "reason": "Glass repair"},
        headers=fresh(s["mgr"]),
    )
    assert calls["booking"] == 201
    assert calls["n"] >= 2  # the write conflict made the driver re-run the block's transaction
    assert r.status_code == 409, r.text
    assert r.json()["error"]["code"] == "SCHEDULE_CONFLICT"
    assert (await C.courts().find_one({"_id": court}))["blocks"] == []
    assert await C.bookings().count_documents({"status": "confirmed"}) == 1


# ---------- walk-ins (manager_ops.add_walk_in) take the same fence ----------


def walk_in_body(court: Any, hhmm: str = "20:30") -> dict[str, Any]:
    return {"courtId": str(court), "slotStart": bh(hhmm), "walkIn": {"name": "Hamad"}}


async def test_a_block_committed_while_a_walk_in_is_being_added_refuses_the_walk_in(
    api: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    s = await setup(with_booking=None)
    court = s["club"]["courts"][0]["_id"]
    real_txn = manager_ops.run_txn
    done: dict[str, int] = {}

    async def block_first(fn: Any) -> Any:
        # the walk-in has already checked the court (no block yet); another manager tab commits the block now
        r = await api.post(
            f"{M}/courts/{court}/blocks",
            json={"from": bh("19:00"), "to": bh("22:00"), "reason": "Glass repair"},
            headers=fresh(s["mgr"]),
        )
        done["block"] = r.status_code
        return await real_txn(fn)

    monkeypatch.setattr(manager_ops, "run_txn", block_first)
    r = await api.post(f"{M}/bookings", json=walk_in_body(court), headers=fresh(s["mgr"]))
    assert done["block"] == 201
    assert r.status_code == 422, r.text
    assert r.json()["error"]["details"]["reason"] == "blocked"
    assert await C.bookings().count_documents({"status": "confirmed"}) == 0


async def test_a_closed_special_day_committed_while_a_walk_in_is_being_added_refuses_the_walk_in(
    api: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    s = await setup(with_booking=None)
    court = s["club"]["courts"][0]["_id"]
    real_txn = manager_ops.run_txn
    done: dict[str, int] = {}

    async def close_day_first(fn: Any) -> Any:
        sp = {"label": "National Day", "fromDate": THU, "toDate": THU, "closed": True, "version": 1}
        done["special"] = (await api.post(f"{M}/club/special-schedules", json=sp, headers=fresh(s["mgr"]))).status_code
        return await real_txn(fn)

    monkeypatch.setattr(manager_ops, "run_txn", close_day_first)
    r = await api.post(f"{M}/bookings", json=walk_in_body(court), headers=fresh(s["mgr"]))
    assert done["special"] == 201
    assert r.status_code == 422, r.text
    assert await C.bookings().count_documents({"status": "confirmed"}) == 0


async def test_a_walk_in_committed_while_a_block_is_being_added_is_seen_by_the_block(
    api: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    s = await setup(with_booking=None)
    court = s["club"]["courts"][0]["_id"]
    real = manager_settings._future_bookings
    calls: dict[str, Any] = {"n": 0}

    async def walk_in_lands_after_the_read(*args: Any, **kwargs: Any) -> Any:
        calls["n"] += 1
        seen = await real(*args, **kwargs)  # the block's transaction has read "no bookings affected"
        if calls["n"] == 1:
            r = await api.post(f"{M}/bookings", json=walk_in_body(court), headers=fresh(s["mgr"]))
            calls["walk_in"] = r.status_code
        return seen

    monkeypatch.setattr(manager_settings, "_future_bookings", walk_in_lands_after_the_read)
    r = await api.post(
        f"{M}/courts/{court}/blocks",
        json={"from": bh("19:00"), "to": bh("22:00"), "reason": "Glass repair"},
        headers=fresh(s["mgr"]),
    )
    # exactly one of the two wins: the walk-in committed first, so the block is refused and lists it
    assert calls["walk_in"] == 201
    assert calls["n"] >= 2  # the write conflict made the driver re-run the block's transaction
    assert r.status_code == 409, r.text
    assert r.json()["error"]["code"] == "SCHEDULE_CONFLICT"
    assert (await C.courts().find_one({"_id": court}))["blocks"] == []
    assert await C.bookings().count_documents({"status": "confirmed", "source": "walk_in"}) == 1
