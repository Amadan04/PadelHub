"""Jobs loop (spec/02): auto-complete (D11), review prompts (BR-70/80), payment reminders (BR-45), invite expiry
(BR-44), waitlist close (BR-62). Runs every 5 minutes from the lifespan task and lazily (at most once a
minute) on relevant reads.

Every job claims its work with a conditional update first, so two instances or a double run never act twice.
Each job takes `now` so tests can drive the clock.
"""

import asyncio
import logging
from datetime import date, datetime, timedelta
from typing import Any

from bson import ObjectId

from app.core.config import get_settings
from app.core.money import fmt_bhd
from app.core.time import fmt_day, to_local, utcnow
from app.db import collections as C
from app.db.transactions import Session, run_txn
from app.services import audit, booking_money, notifications

log = logging.getLogger("padelhub.jobs")

COMPLETE_AFTER = timedelta(minutes=30)  # D11
REMIND_BEFORE = timedelta(hours=6)  # BR-45
REVIEW_WINDOW = timedelta(days=30)  # BR-80
LAZY_EVERY = timedelta(minutes=1)


def owes(p: dict[str, Any]) -> int:
    if not booking_money.is_active(p) or p.get("coveredByBooker"):
        return 0
    return max(0, int(p["shareFils"]) - int(p["paidFils"]))


async def complete_finished(now: datetime) -> int:
    """D11: a confirmed booking (not a no-show) becomes `completed` 30 min after it ends."""
    res = await C.bookings().update_many(
        {"status": "confirmed", "slotEnd": {"$lte": now - COMPLETE_AFTER}},
        {"$set": {"status": "completed", "statusChangedAt": now, "updatedAt": now}},
    )
    return res.modified_count


async def review_prompts(now: datetime) -> int:
    """BR-70: once a booking is completed, each player on it (booker + accepted invitees) is asked to rate it."""
    sent = 0
    async for b in C.bookings().find(
        {"status": "completed", "reviewPromptSentAt": None, "slotStart": {"$gte": now - REVIEW_WINDOW}}
    ):
        club = await C.clubs().find_one({"_id": b["clubId"]}, {"name": 1})
        name = club["name"] if club else "the club"
        ids: list[ObjectId] = []

        async def txn(s: Session, b: dict[str, Any] = b, name: str = name, ids: list[ObjectId] = ids) -> None:
            claimed = await C.bookings().update_one(
                {"_id": b["_id"], "reviewPromptSentAt": None}, {"$set": {"reviewPromptSentAt": now}}, session=s
            )
            if not claimed.modified_count:
                return
            when = fmt_day(date.fromisoformat(b["businessDate"]))  # after-midnight slots: the club day
            for p in b["players"]:
                if p.get("userId") and p["inviteStatus"] == "accepted":
                    ids.append(
                        await notifications.create(
                            s,
                            p["userId"],
                            "review_prompt",
                            f"How was {name}?",
                            f"Rate your game on {when}. It takes ten seconds and helps other players.",
                            path=f"/bookings/{b['_id']}/review",
                            data={"bookingId": b["_id"]},
                        )
                    )

        await run_txn(txn)
        await notifications.deliver(ids)
        sent += len(ids)
    return sent


async def payment_reminders(now: datetime) -> int:
    """BR-45: from 6 h before start, tell the booker once if any share is still unpaid."""
    sent = 0
    cursor = C.bookings().find(
        {
            "status": "confirmed",
            "bookerId": {"$ne": None},
            "reminderSentAt": None,
            "slotStart": {"$gt": now, "$lte": now + REMIND_BEFORE},
        }
    )
    async for b in cursor:
        total = sum(owes(p) for p in b["players"])
        if total <= 0:
            continue
        ids: list[ObjectId] = []

        async def txn(s: Session, b: dict[str, Any] = b, total: int = total, ids: list[ObjectId] = ids) -> None:
            claimed = await C.bookings().update_one(
                {"_id": b["_id"], "reminderSentAt": None}, {"$set": {"reminderSentAt": now}}, session=s
            )
            if not claimed.modified_count:
                return
            t = f"{to_local(b['slotStart']):%H:%M}"
            today = to_local(now).date().isoformat() == b["businessDate"]
            when = "tonight" if today else fmt_day(date.fromisoformat(b["businessDate"]))
            ids.append(
                await notifications.create(
                    s,
                    b["bookerId"],
                    "payment_reminder",
                    f"{fmt_bhd(total)} still owed for {when}",
                    f"{fmt_bhd(total)} still owed on your {t} game. Pay now or mark it paid at the club.",
                    path="/bookings",
                    data={"bookingId": b["_id"]},
                )
            )

        await run_txn(txn)
        await notifications.deliver(ids)
        sent += len(ids)
    return sent


async def expire_invites(now: datetime) -> int:
    """BR-44: invites still pending when the slot starts expire; their unpaid share moves to the booker (BR-43)."""
    expired = 0
    async for b in C.bookings().find(
        {"status": {"$in": ["confirmed", "completed"]}, "slotStart": {"$lte": now}, "players.inviteStatus": "pending"},
        {"_id": 1},
    ):

        async def txn(s: Session, bid: ObjectId = b["_id"]) -> int:
            doc = await C.bookings().find_one({"_id": bid}, session=s)
            if not doc:
                return 0
            idx = [i for i, p in enumerate(doc["players"]) if p["inviteStatus"] == "pending"]
            if not idx:
                return 0
            await C.bookings().update_one(
                {"_id": bid},
                {"$set": {**{f"players.{i}.inviteStatus": "expired" for i in idx}, "updatedAt": now}},
                session=s,
            )
            for i in idx:
                doc["players"][i]["inviteStatus"] = "expired"
                p = doc["players"][i]
                if p.get("invitationId") and p.get("userId"):
                    await C.notifications().update_many(
                        {"userId": p["userId"], "data.invitationId": p["invitationId"], "actionState": "pending"},
                        {"$set": {"actionState": "done"}},
                        session=s,
                    )
            await booking_money.apply_recalc(s, doc)
            await audit.record(
                s,
                actor_id="system",
                actor_role="system",
                action="invites_expired",
                collection="bookings",
                document_id=bid,
                summary=f"{len(idx)} pending invite(s) expired at slot start",
                after={"expiredIndexes": idx},
            )
            return len(idx)

        expired += await run_txn(txn)
    return expired


async def close_waitlists(now: datetime) -> int:
    """BR-62: entries for a started slot are closed."""
    res = await C.waitlist().delete_many({"slotStart": {"$lte": now}})
    return res.deleted_count


JOBS = (complete_finished, review_prompts, payment_reminders, expire_invites, close_waitlists)


async def run_all(now: datetime | None = None) -> dict[str, int]:
    """One pass of every job; a failing job is logged and doesn't stop the others."""
    now = now or utcnow()
    out: dict[str, int] = {}
    for job in JOBS:
        try:
            out[job.__name__] = await job(now)
        except Exception:
            log.exception("job %s failed", job.__name__)
            out[job.__name__] = -1
    return out


_last_run: datetime | None = None
_running: asyncio.Task[Any] | None = None


def maybe_run() -> None:
    """Lazy trigger from reads: at most once a minute, in the background, never blocking the request."""
    global _last_run, _running
    if not get_settings().jobs_enabled:
        return
    now = utcnow()
    if (_last_run and now - _last_run < LAZY_EVERY) or (_running and not _running.done()):
        return
    _last_run = now
    _running = asyncio.get_running_loop().create_task(run_all(now))


async def loop() -> None:
    while True:
        try:
            await run_all()
        except Exception:  # pragma: no cover - run_all already logs per job
            log.exception("jobs loop pass failed")
        await asyncio.sleep(get_settings().jobs_interval_seconds)
