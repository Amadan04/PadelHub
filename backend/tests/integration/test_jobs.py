"""Jobs loop: auto-complete (D11), payment reminders (BR-45), invite expiry (BR-44), waitlist close (BR-62)."""

from datetime import UTC, datetime, timedelta

import pytest
from httpx import AsyncClient

from app.core.time import utcnow
from app.db import collections as C
from app.db.collections import oid
from app.services import jobs
from tests.builders import add_waitlist, make_booking, make_club
from tests.integration.test_booking_flows import _invite_booking, frozen  # noqa: F401  (fixture)
from tests.integration.test_bookings import bh

pytestmark = pytest.mark.db


async def test_complete_finished_after_30_minutes_and_only_once() -> None:
    club = await make_club(courts=2)
    now = datetime(2026, 11, 12, 18, 0, tzinfo=UTC)
    ended_long_ago = await make_booking(
        club, club["courts"][0], now - timedelta(minutes=121), business_date="2026-11-12"
    )
    ended_recently = await make_booking(
        club, club["courts"][1], now - timedelta(minutes=110), business_date="2026-11-12"
    )
    no_show = await make_booking(
        club, club["courts"][0], now - timedelta(hours=5), business_date="2026-11-12", status="no_show"
    )

    assert await jobs.complete_finished(now) >= 1  # the test DB is shared, other tests' bookings count too
    statuses = {b["_id"]: b["status"] async for b in C.bookings().find({"clubId": club["_id"]})}
    assert statuses[ended_long_ago["_id"]] == "completed"  # ended 31 min ago
    assert statuses[ended_recently["_id"]] == "confirmed"  # ended 20 min ago
    assert statuses[no_show["_id"]] == "no_show"
    assert await jobs.complete_finished(now) == 0


@pytest.mark.usefixtures("frozen")
async def test_payment_reminder_once_inside_the_six_hour_window(api: AsyncClient) -> None:
    ctx = await _invite_booking(api, mode="share_card", n_invitees=2, at="20:30")
    start = datetime.fromisoformat(bh("20:30").replace("Z", "+00:00"))
    booker = ctx["booker"]["oid"]

    assert await jobs.payment_reminders(start - timedelta(hours=7)) == 0  # too early
    assert await jobs.payment_reminders(start - timedelta(hours=5)) == 1
    n = await C.notifications().find_one({"userId": booker, "type": "payment_reminder"})
    assert n is not None
    assert n["body"] == "BHD 9.332 still owed on your 20:30 game. Pay now or mark it paid at the club."
    assert await jobs.payment_reminders(start - timedelta(hours=4)) == 0  # already sent
    assert await C.notifications().count_documents({"userId": booker, "type": "payment_reminder"}) == 1


@pytest.mark.usefixtures("frozen")
async def test_no_reminder_when_everything_is_paid(api: AsyncClient) -> None:
    await _invite_booking(api, mode="full_card", n_invitees=2, at="22:00")
    start = datetime.fromisoformat(bh("22:00").replace("Z", "+00:00"))
    assert await jobs.payment_reminders(start - timedelta(hours=1)) == 0


@pytest.mark.usefixtures("frozen")
async def test_pending_invites_expire_at_start_and_the_booker_absorbs_the_share(api: AsyncClient) -> None:
    ctx = await _invite_booking(api, mode="at_club", n_invitees=2, at="20:30")
    start = datetime.fromisoformat(bh("20:30").replace("Z", "+00:00"))
    bid = oid(ctx["booking"]["id"])

    assert await jobs.expire_invites(start - timedelta(minutes=1)) == 0
    assert await jobs.expire_invites(start + timedelta(minutes=1)) == 2
    b = await C.bookings().find_one({"_id": bid})
    assert b is not None
    assert [p["inviteStatus"] for p in b["players"]] == ["accepted", "expired", "expired"]
    assert [p["shareFils"] for p in b["players"]] == [14000, 0, 0]
    assert await C.notifications().count_documents({"type": "invite_received", "actionState": "pending"}) == 0
    assert await C.audit_logs().count_documents({"action": "invites_expired", "documentId": bid}) == 1
    assert await jobs.expire_invites(start + timedelta(minutes=2)) == 0


async def test_close_waitlists_for_started_slots_only() -> None:
    club = await make_club(courts=1)
    now = utcnow()
    await add_waitlist(club, now - timedelta(minutes=1), "2026-11-12", 3)
    await add_waitlist(club, now + timedelta(hours=2), "2026-11-12", 2)
    assert await jobs.close_waitlists(now) == 3
    assert await C.waitlist().count_documents({"clubId": club["_id"]}) == 2


async def test_one_failing_job_does_not_stop_the_others(monkeypatch: pytest.MonkeyPatch) -> None:
    async def boom(now: datetime) -> int:
        raise RuntimeError("boom")

    boom.__name__ = "boom"
    monkeypatch.setattr(jobs, "JOBS", (boom, jobs.close_waitlists))
    out = await jobs.run_all()
    assert out["boom"] == -1
    assert out["close_waitlists"] >= 0


@pytest.mark.usefixtures("frozen")
async def test_review_prompt_goes_to_accepted_players_once(api: AsyncClient) -> None:
    ctx = await _invite_booking(api, mode="at_club", n_invitees=2, at="20:30")
    bid = oid(ctx["booking"]["id"])
    ali = ctx["friends"][0]
    await C.bookings().update_one({"_id": bid}, {"$set": {"players.1.inviteStatus": "accepted"}})
    start = datetime.fromisoformat(bh("20:30").replace("Z", "+00:00"))
    after = start + timedelta(hours=3)

    assert await jobs.review_prompts(after) == 0  # not completed yet
    assert await jobs.complete_finished(after) >= 1
    assert await jobs.review_prompts(after) == 2  # booker + Ali; Maryam's invite is still pending
    who = {n["userId"] async for n in C.notifications().find({"type": "review_prompt", "data.bookingId": bid})}
    assert who == {ctx["booker"]["oid"], ali["oid"]}
    n = await C.notifications().find_one({"type": "review_prompt", "userId": ali["oid"]})
    assert n is not None
    assert n["title"].startswith("How was ")
    assert n["data"]["path"] == f"/bookings/{bid}/review"
    assert await jobs.review_prompts(after) == 0


async def test_no_prompt_for_old_bookings() -> None:
    club = await make_club(courts=1)
    now = utcnow()
    await make_booking(
        club, club["courts"][0], now - timedelta(days=31), business_date="2026-10-01", status="completed"
    )
    before = await C.notifications().count_documents({"type": "review_prompt"})
    await jobs.review_prompts(now)
    assert await C.notifications().count_documents({"type": "review_prompt"}) == before
