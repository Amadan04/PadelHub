"""Direct-to-DB builders for integration tests (clubs, courts, bookings, waitlist)."""

from datetime import datetime, timedelta
from typing import Any

from bson import ObjectId

from app.core.money import to_d128
from app.core.time import utcnow
from app.db import collections as C

_n = 0


def _next() -> int:
    global _n
    _n += 1
    return _n


ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"


def _code(n: int) -> str:
    chars = []
    for _ in range(4):
        n, r = divmod(n, len(ALPHABET))
        chars.append(ALPHABET[r])
    return "PH-" + "".join(chars)


def week(open_: str = "07:00", close: str = "01:00", first: str = "16:00") -> list[dict[str, Any]]:
    return [{"day": d, "closed": False, "open": open_, "close": close, "firstSlot": first} for d in range(7)]


def bands(base: int = 12000, peak: int | None = 14000, peak_from: str = "20:30") -> list[dict[str, Any]]:
    out = [{"days": list(range(7)), "from": "00:00", "price": to_d128(base)}]
    if peak is not None:
        out.append({"days": list(range(7)), "from": peak_from, "price": to_d128(peak)})
    return out


async def make_club(
    *,
    name: str | None = None,
    courts: int = 4,
    court_type: str = "indoor",
    governorate: str = "Northern",
    area: str = "Saar",
    status: str = "approved",
    schedule: list[dict[str, Any]] | None = None,
    price_bands: list[dict[str, Any]] | None = None,
    rating: tuple[int, int] = (0, 0),
    manager_id: ObjectId | None = None,
    **extra: Any,
) -> dict[str, Any]:
    n = _next()
    club_id = ObjectId()
    club = {
        "_id": club_id,
        "name": name or f"Club {n}",
        "slug": f"club-{n}",
        "governorate": governorate,
        "area": area,
        "address": f"Road {n}",
        "location": None,
        "contact": {"phone": "+97317000000", "email": f"club{n}@example.com"},
        "crNumber": f"CR{n}",
        "amenities": ["Café", "Showers"],
        "photos": [],
        "weeklySchedule": schedule or week(),
        "specialSchedules": [],
        "priceBands": price_bands or bands(),
        "cancellationDeadlineHours": 6,
        "bookingHorizonDays": 14,
        "status": status,
        "rejection": None,
        "ratingSum": rating[0],
        "ratingCount": rating[1],
        "managerIds": [manager_id] if manager_id else [],
        "version": 1,
        "createdAt": utcnow(),
        "updatedAt": None,
        "approvedAt": utcnow() if status == "approved" else None,
        **extra,
    }
    await C.clubs().insert_one(club)
    court_docs = [
        {
            "_id": ObjectId(),
            "clubId": club_id,
            "name": f"Court {i + 1}",
            "number": i + 1,
            "type": court_type,
            "surface": "Panoramic glass",
            "priceBands": None,
            "blocks": [],
            "isActive": True,
            "version": 1,
            "createdAt": utcnow(),
            "updatedAt": None,
        }
        for i in range(courts)
    ]
    if court_docs:
        await C.courts().insert_many(court_docs)
    club["courts"] = court_docs
    return club


async def make_booking(
    club: dict[str, Any],
    court: dict[str, Any],
    start: datetime,
    *,
    business_date: str,
    booker_id: ObjectId | None = None,
    status: str = "confirmed",
    price: int = 12000,
    code: str | None = None,
) -> dict[str, Any]:
    n = _next()
    doc = {
        "_id": ObjectId(),
        "code": code or _code(n),
        "clubId": club["_id"],
        "courtId": court["_id"],
        "slotStart": start,
        "slotEnd": start + timedelta(minutes=90),
        "businessDate": business_date,
        "status": status,
        "checkedInAt": None,
        "price": to_d128(price),
        "payMode": "at_club",
        "bookerId": booker_id,
        "players": [
            {
                "userId": booker_id,
                "email": None,
                "name": "Booker",
                "role": "booker",
                "inviteStatus": "accepted",
                "shareFils": price,
                "paidFils": 0,
                "coveredByBooker": False,
                "invitationId": None,
            }
        ],
        "walkIn": None,
        "source": "app",
        "createdAt": utcnow(),
        "updatedAt": None,
    }
    await C.bookings().insert_one(doc)
    return doc


async def add_waitlist(club: dict[str, Any], start: datetime, business_date: str, n: int) -> None:
    for _ in range(n):
        await C.waitlist().insert_one(
            {
                "clubId": club["_id"],
                "courtId": None,
                "slotStart": start,
                "businessDate": business_date,
                "userId": ObjectId(),
                "createdAt": utcnow(),
                "notifiedAt": None,
            }
        )
