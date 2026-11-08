"""Reviews (UC8, FR17, BR-80..BR-83).

A player on a completed booking (booker or accepted invitee) can review it once, within 30 days. The club's
`ratingSum` / `ratingCount` change in the same transaction as the review, so the average is never out of step.
"""

from datetime import date, datetime, timedelta
from typing import Any

from bson import ObjectId
from pymongo.errors import DuplicateKeyError

from app.auth.deps import CurrentUser
from app.core.errors import AppError
from app.core.time import fmt_day, fmt_range, iso_z, utcnow
from app.db import collections as C
from app.db.transactions import Session, run_txn
from app.services import audit
from app.services.clubs import rating

WINDOW = timedelta(days=30)  # BR-80
REASONS = ("offensive", "spam", "not_about_club", "other")  # BR-83


def eligibility(b: dict[str, Any], user_id: ObjectId, now: datetime) -> str | None:
    """None when the user may review this booking, else the reason they can't."""
    me = next((p for p in b["players"] if p.get("userId") == user_id), None)
    if me is None or me["inviteStatus"] != "accepted":
        return "not_a_player"
    if b["status"] != "completed":
        return "not_completed"
    if now - b["slotStart"] > WINDOW:
        return "too_late"
    return None


REASON_TEXT = {
    "not_a_player": "Only players on this booking can review it.",
    "not_completed": "You can review once the game is completed.",
    "too_late": "Reviews close 30 days after the game.",
}


async def _booking(booking_id: ObjectId, s: Session | None = None) -> dict[str, Any]:
    b = await C.bookings().find_one({"_id": booking_id}, session=s)
    if not b:
        raise AppError("NOT_FOUND", "That booking doesn't exist.", 404)
    return b


async def _club_summary(club_id: ObjectId, s: Session | None = None) -> dict[str, Any]:
    club = await C.clubs().find_one(
        {"_id": club_id}, {"name": 1, "slug": 1, "ratingSum": 1, "ratingCount": 1}, session=s
    )
    if not club:
        raise AppError("NOT_FOUND", "That club doesn't exist.", 404)
    return {
        "id": str(club["_id"]),
        "name": club["name"],
        "slug": club["slug"],
        "rating": rating(club),
        "count": int(club.get("ratingCount", 0)),
    }


def review_out(r: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(r["_id"]),
        "bookingId": str(r["bookingId"]),
        "rating": r["rating"],
        "comment": r.get("comment") or "",
        "createdAt": iso_z(r["createdAt"]),
        "updatedAt": iso_z(r["updatedAt"]) if r.get("updatedAt") else None,
    }


async def status_for(booking_id: ObjectId, user: CurrentUser) -> dict[str, Any]:
    """GET /bookings/{id}/review: my review, or whether I may write one (and why not)."""
    b = await _booking(booking_id)
    if not any(p.get("userId") == user.id for p in b["players"]):
        raise AppError("FORBIDDEN", "You're not on this booking.", 403)
    court = await C.courts().find_one({"_id": b["courtId"]}, {"number": 1})
    mine = await C.reviews().find_one({"bookingId": booking_id, "userId": user.id})
    reason = "already_reviewed" if mine else eligibility(b, user.id, utcnow())
    return {
        "eligible": reason is None,
        "reason": reason,
        "review": review_out(mine) if mine else None,
        "club": await _club_summary(b["clubId"]),
        "booking": {
            "id": str(b["_id"]),
            "courtNumber": court["number"] if court else None,
            "dayLabel": fmt_day(date.fromisoformat(b["businessDate"])),
            "timeLabel": fmt_range(b["slotStart"], b["slotEnd"]),
        },
    }


def _clean(comment: str | None) -> str:
    return (comment or "").strip()[:500]


async def create(
    booking_id: ObjectId, user: CurrentUser, stars: int, comment: str | None, ip: str | None
) -> dict[str, Any]:
    now = utcnow()

    async def txn(s: Session) -> dict[str, Any]:
        b = await _booking(booking_id, s)
        reason = eligibility(b, user.id, now)
        if reason:
            raise AppError("FORBIDDEN", REASON_TEXT[reason], 403, {"reason": reason})
        doc = {
            "_id": ObjectId(),
            "clubId": b["clubId"],
            "bookingId": booking_id,
            "userId": user.id,
            "rating": stars,
            "comment": _clean(comment),
            "reports": [],
            "reportCount": 0,
            "status": "visible",
            "removedBy": None,
            "createdAt": now,
            "updatedAt": None,
        }
        try:
            await C.reviews().insert_one(doc, session=s)
        except DuplicateKeyError as exc:
            raise AppError("ALREADY_REVIEWED", "You've already reviewed this game.", 409) from exc
        await C.clubs().update_one({"_id": b["clubId"]}, {"$inc": {"ratingSum": stars, "ratingCount": 1}}, session=s)
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="review_created",
            collection="reviews",
            document_id=doc["_id"],
            after={"rating": stars, "bookingId": str(booking_id)},
            ip=ip,
        )
        return {"review": review_out(doc), "club": await _club_summary(b["clubId"], s)}

    return await run_txn(txn)


async def _own(review_id: ObjectId, user: CurrentUser, s: Session) -> dict[str, Any]:
    r = await C.reviews().find_one({"_id": review_id, "status": "visible"}, session=s)
    if not r:
        raise AppError("NOT_FOUND", "That review doesn't exist.", 404)
    if r["userId"] != user.id:
        raise AppError("FORBIDDEN", "Only the author can change this review.", 403)
    return r


async def update(
    review_id: ObjectId, user: CurrentUser, stars: int | None, comment: str | None, ip: str | None
) -> dict[str, Any]:
    async def txn(s: Session) -> dict[str, Any]:
        r = await _own(review_id, user, s)
        new_rating = stars if stars is not None else r["rating"]
        changes: dict[str, Any] = {"rating": new_rating, "updatedAt": utcnow()}
        if comment is not None:
            changes["comment"] = _clean(comment)
        await C.reviews().update_one({"_id": review_id}, {"$set": changes}, session=s)
        if new_rating != r["rating"]:
            await C.clubs().update_one(
                {"_id": r["clubId"]}, {"$inc": {"ratingSum": new_rating - r["rating"]}}, session=s
            )
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="review_updated",
            collection="reviews",
            document_id=review_id,
            before={"rating": r["rating"]},
            after={"rating": new_rating},
            ip=ip,
        )
        return {"review": review_out({**r, **changes}), "club": await _club_summary(r["clubId"], s)}

    return await run_txn(txn)


async def delete(review_id: ObjectId, user: CurrentUser, ip: str | None) -> dict[str, Any]:
    async def txn(s: Session) -> dict[str, Any]:
        r = await _own(review_id, user, s)
        await C.reviews().delete_one({"_id": review_id}, session=s)
        await C.clubs().update_one(
            {"_id": r["clubId"]}, {"$inc": {"ratingSum": -r["rating"], "ratingCount": -1}}, session=s
        )
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="review_deleted",
            collection="reviews",
            document_id=review_id,
            before={"rating": r["rating"], "bookingId": str(r["bookingId"])},
            ip=ip,
        )
        return {"club": await _club_summary(r["clubId"], s)}

    return await run_txn(txn)


async def report(review_id: ObjectId, user: CurrentUser, reason: str, note: str | None) -> None:
    """BR-83: once per user; the review joins the admin queue."""
    r = await C.reviews().find_one({"_id": review_id, "status": "visible"}, {"userId": 1})
    if not r:
        raise AppError("NOT_FOUND", "That review doesn't exist.", 404)
    if r["userId"] == user.id:
        raise AppError("FORBIDDEN", "You can't report your own review.", 403)
    entry = {"userId": user.id, "reason": reason, "note": (note or "").strip()[:300] or None, "at": utcnow()}
    res = await C.reviews().update_one(
        {"_id": review_id, "reports.userId": {"$ne": user.id}},
        {"$push": {"reports": entry}, "$inc": {"reportCount": 1}},
    )
    if not res.modified_count:
        raise AppError("DUPLICATE", "You've already reported this review.", 409)


async def flags_for(b: dict[str, Any], user_id: ObjectId, now: datetime | None = None) -> tuple[bool, int | None]:
    """(reviewable, my rating or None) for booking cards (1h): rate button vs stars."""
    mine = await C.reviews().find_one({"bookingId": b["_id"], "userId": user_id}, {"rating": 1})
    if mine:
        return False, int(mine["rating"])
    return eligibility(b, user_id, now or utcnow()) is None, None
