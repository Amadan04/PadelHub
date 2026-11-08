"""Live availability matrix (FR05, BR-20): courts × slots for one club and business date, computed from the
schedule, special schedules, price bands, maintenance blocks, confirmed bookings and waitlists.

Data access is batched: one query each for courts, bookings and waitlist counts per call (or per search),
served by the indexes `club_active`, `club_day` and `club_slot`.
"""

from collections import defaultdict
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
from typing import Any, Literal

from bson import ObjectId

from app.core.time import utcnow
from app.db import collections as C
from app.services.avail_rules import is_hot
from app.services.pricing import slot_price
from app.services.slots import DaySchedule, Slot, effective_schedule, slots_for

CellStatus = Literal["free", "booked", "blocked", "past", "mine", "closed"]
ACTIVE_STATUSES = ["confirmed", "completed", "no_show"]


@dataclass
class Cell:
    status: CellStatus
    price: int
    booking_id: ObjectId | None = None


@dataclass
class SlotSummary:
    slot: Slot
    free_courts: int
    hot: bool
    status: Literal["open", "full", "past", "closed"]
    price: int  # lowest price among the club's courts for this slot
    waiting: int


@dataclass
class Matrix:
    club: dict[str, Any]
    business_date: date
    schedule: DaySchedule
    courts: list[dict[str, Any]]
    slots: list[SlotSummary]
    cells: list[list[Cell]]  # [court][slot]
    peak: tuple[str, int] | None = field(default=None)

    def free_starts(self) -> list[datetime]:
        return [s.slot.start for s in self.slots if s.status == "open"]


@dataclass
class DayData:
    """Pre-fetched data for a set of clubs on one business date."""

    courts: dict[ObjectId, list[dict[str, Any]]]
    bookings: dict[ObjectId, list[dict[str, Any]]]
    waiting: dict[tuple[ObjectId, datetime], int]


async def load_day(club_ids: list[ObjectId], business_date: date) -> DayData:
    courts: dict[ObjectId, list[dict[str, Any]]] = defaultdict(list)
    async for c in C.courts().find({"clubId": {"$in": club_ids}, "isActive": True}).sort("number", 1):
        courts[c["clubId"]].append(c)
    bookings: dict[ObjectId, list[dict[str, Any]]] = defaultdict(list)
    ymd = business_date.isoformat()
    cursor = C.bookings().find(
        {"clubId": {"$in": club_ids}, "businessDate": ymd, "status": {"$in": ACTIVE_STATUSES}},
        {"courtId": 1, "clubId": 1, "slotStart": 1, "bookerId": 1, "players.userId": 1, "status": 1},
    )
    async for b in cursor:
        bookings[b["clubId"]].append(b)
    waiting: dict[tuple[ObjectId, datetime], int] = {}
    pipeline: list[dict[str, Any]] = [
        {"$match": {"clubId": {"$in": club_ids}, "businessDate": ymd}},
        {"$group": {"_id": {"club": "$clubId", "start": "$slotStart"}, "n": {"$sum": 1}}},
    ]
    async for row in await C.waitlist().aggregate(pipeline):
        waiting[(row["_id"]["club"], row["_id"]["start"])] = row["n"]
    return DayData(courts, bookings, waiting)


def _blocked(court: dict[str, Any], slot: Slot) -> bool:
    return any(b["from"] < slot.end and b["to"] > slot.start for b in court.get("blocks") or [])


def build_matrix(
    club: dict[str, Any],
    business_date: date,
    data: DayData,
    *,
    now: datetime | None = None,
    user_id: ObjectId | None = None,
) -> Matrix:
    now = now or utcnow()
    schedule = effective_schedule(club, business_date)
    slots = slots_for(schedule)
    courts = data.courts.get(club["_id"], [])
    horizon_end = now + timedelta(days=int(club.get("bookingHorizonDays", 14)))
    taken: dict[tuple[ObjectId, datetime], dict[str, Any]] = {
        (b["courtId"], b["slotStart"]): b for b in data.bookings.get(club["_id"], [])
    }
    bookable_club = club.get("status") == "approved"

    cells: list[list[Cell]] = []
    for court in courts:
        row: list[Cell] = []
        for slot in slots:
            price = slot_price(club, court, schedule, slot)
            booking = taken.get((court["_id"], slot.start))
            status: CellStatus
            if slot.start <= now:
                status = "past"
            elif booking is not None:
                mine = user_id is not None and (
                    booking.get("bookerId") == user_id
                    or any(p.get("userId") == user_id for p in booking.get("players") or [])
                )
                status = "mine" if mine else "booked"
            elif _blocked(court, slot):
                status = "blocked"
            elif slot.start > horizon_end or not bookable_club:
                status = "closed"
            else:
                status = "free"
            row.append(Cell(status, price, booking["_id"] if booking else None))
        cells.append(row)

    summaries: list[SlotSummary] = []
    for j, slot in enumerate(slots):
        column = [cells[i][j] for i in range(len(courts))]
        free = sum(1 for c in column if c.status == "free")
        waiting = data.waiting.get((club["_id"], slot.start), 0)
        if slot.start <= now:
            st: Literal["open", "full", "past", "closed"] = "past"
        elif any(c.status == "closed" for c in column) and free == 0:
            st = "closed"
        elif free == 0:
            st = "full"
        else:
            st = "open"
        prices = [c.price for c in column] or [0]
        summaries.append(
            SlotSummary(slot, free, is_hot(free, len(courts), waiting), st, min(prices), waiting)
        )
    return Matrix(club, business_date, schedule, courts, summaries, cells)


async def club_matrix(
    club: dict[str, Any], business_date: date, *, user_id: ObjectId | None = None, now: datetime | None = None
) -> Matrix:
    data = await load_day([club["_id"]], business_date)
    return build_matrix(club, business_date, data, now=now, user_id=user_id)
