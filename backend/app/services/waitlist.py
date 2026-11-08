"""Waitlist (UC6: FR13; BR-60..BR-63)."""

from datetime import timedelta
from typing import Any

from bson import ObjectId
from pymongo.errors import DuplicateKeyError

from app.auth.deps import CurrentUser
from app.core.errors import AppError
from app.core.time import fmt_range, iso_z, utcnow
from app.db import collections as C
from app.services.availability import club_matrix
from app.services.bookings import when_text
from app.services.slots import find_slot

MAX_ACTIVE = 10


async def join(user: CurrentUser, club_id: ObjectId, court_id: ObjectId | None, slot_start: Any) -> dict[str, Any]:
    club = await C.clubs().find_one({"_id": club_id, "status": "approved"})
    if not club:
        raise AppError("NOT_FOUND", "That club doesn't exist.", 404)
    slot = find_slot(club, slot_start)
    if slot is None or slot.start <= utcnow():
        raise AppError("SLOT_NOT_BOOKABLE", "You can't wait for that slot.", 422, {"reason": "past"})
    m = await club_matrix(club, slot.business_date)
    col = next((j for j, s in enumerate(m.slots) if s.slot.start == slot.start), None)
    if col is None:
        raise AppError("SLOT_NOT_BOOKABLE", "You can't wait for that slot.", 422, {"reason": "off_grid"})
    if court_id is not None:
        row = next((i for i, c in enumerate(m.courts) if c["_id"] == court_id), None)
        if row is None:
            raise AppError("NOT_FOUND", "That court doesn't exist.", 404)
        if m.cells[row][col].status == "free":
            raise AppError("CONFLICT", "That court is free. Book it instead.", 409)
    elif m.slots[col].free_courts > 0:
        raise AppError("CONFLICT", "There's still a free court. Book it instead.", 409)
    active = await C.waitlist().count_documents({"userId": user.id, "slotStart": {"$gt": utcnow()}})
    if active >= MAX_ACTIVE:
        raise AppError("CONFLICT", f"You can wait for at most {MAX_ACTIVE} slots at once.", 409)
    doc = {
        "clubId": club_id,
        "courtId": court_id,
        "slotStart": slot.start,
        "businessDate": slot.business_date.isoformat(),
        "userId": user.id,
        "createdAt": utcnow(),
        "notifiedAt": None,
    }
    try:
        res = await C.waitlist().insert_one(doc)
    except DuplicateKeyError as exc:
        raise AppError("ALREADY_ON_WAITLIST", "You're already on this waitlist.", 409) from exc
    waiting = await C.waitlist().count_documents({"clubId": club_id, "slotStart": slot.start})
    doc["_id"] = res.inserted_id
    return {"entry": await entry_out(doc, club), "waitingCount": waiting}


async def leave(user: CurrentUser, entry_id: ObjectId) -> None:
    res = await C.waitlist().delete_one({"_id": entry_id, "userId": user.id})
    if res.deleted_count == 0:
        raise AppError("NOT_FOUND", "That waitlist entry doesn't exist.", 404)


async def mine(user: CurrentUser) -> list[dict[str, Any]]:
    out = []
    cursor = C.waitlist().find({"userId": user.id, "slotStart": {"$gt": utcnow()}}).sort("slotStart", 1)
    async for w in cursor:
        club = await C.clubs().find_one({"_id": w["clubId"]}) or {}
        out.append(await entry_out(w, club))
    return out


async def entry_out(w: dict[str, Any], club: dict[str, Any]) -> dict[str, Any]:
    court = await C.courts().find_one({"_id": w["courtId"]}) if w.get("courtId") else None
    end = w["slotStart"] + timedelta(minutes=90)
    return {
        "id": str(w["_id"]),
        "clubId": str(w["clubId"]),
        "clubSlug": club.get("slug", ""),
        "clubName": club.get("name", ""),
        "courtId": str(w["courtId"]) if w.get("courtId") else None,
        "courtNumber": court["number"] if court else None,
        "slotStart": iso_z(w["slotStart"]),
        "businessDate": w["businessDate"],
        "whenLabel": when_text(w),
        "timeLabel": fmt_range(w["slotStart"], end),
        "notified": w.get("notifiedAt") is not None,
    }
