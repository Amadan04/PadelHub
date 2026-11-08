"""Cancellation (T2): deadline, late flag, refunds, slot release and waitlist alerts (UC5/UC6: FR11, FR12, FR14;
BR-50..BR-54, BR-61, D1b)."""

from dataclasses import dataclass
from typing import Any

from bson import ObjectId

from app.auth.deps import CurrentUser
from app.core.errors import AppError
from app.core.money import fils_from_decimal, fmt_bhd, to_d128
from app.core.time import utcnow
from app.db import collections as C
from app.db.transactions import Session, run_txn
from app.payments import gateway
from app.services import audit, notifications
from app.services.bookings import is_late, viewer_role, when_text


@dataclass
class CancelResult:
    booking: dict[str, Any]
    late: bool
    refunded: int
    waitlist_notified: int


async def refund_all(s: Session, b: dict[str, Any], actor_id: ObjectId) -> int:
    """Refund every card charge of the booking that isn't refunded yet. Returns fils refunded."""
    charges = [p async for p in C.payments().find({"bookingId": b["_id"], "type": "charge"}, session=s)]
    refunded_of: dict[ObjectId, int] = {}
    async for r in C.payments().find({"bookingId": b["_id"], "type": "refund"}, session=s):
        refunded_of[r["refundOf"]] = refunded_of.get(r["refundOf"], 0) + fils_from_decimal(r["amount"])
    total = 0
    now = utcnow()
    for ch in charges:
        amount = fils_from_decimal(ch["amount"]) - refunded_of.get(ch["_id"], 0)
        if amount <= 0:
            continue
        ref = gateway.refund(ch["gatewayRef"], amount)
        allocations = ch.get("allocations") or [{"playerIndex": ch.get("playerIndex") or 0, "amount": amount}]
        await C.payments().insert_one(
            {
                "bookingId": b["_id"],
                "clubId": b["clubId"],
                "payerId": ch.get("payerId"),
                "playerIndex": ch.get("playerIndex"),
                "type": "refund",
                "amount": to_d128(amount),
                "method": "card",
                "card": ch.get("card"),
                "gatewayRef": ref,
                "refundOf": ch["_id"],
                "allocations": allocations,
                "createdBy": actor_id,
                "createdAt": now,
            },
            session=s,
        )
        dec = {f"players.{a['playerIndex']}.paidFils": -int(a["amount"]) for a in allocations}
        await C.bookings().update_one({"_id": b["_id"]}, {"$inc": dec}, session=s)
        total += amount
    return total


async def notify_waitlist(s: Session, b: dict[str, Any], club: dict[str, Any], court: dict[str, Any]) -> list[ObjectId]:
    """BR-61: everyone waiting for this court (or any court) at this time gets the alert at once."""
    if b["slotStart"] <= utcnow():
        return []
    on_booking = {p.get("userId") for p in b["players"] if p.get("userId")}
    query = {
        "clubId": b["clubId"],
        "slotStart": b["slotStart"],
        "$or": [{"courtId": b["courtId"]}, {"courtId": None}],
    }
    ids: list[ObjectId] = []
    async for w in C.waitlist().find(query, session=s):
        if w["userId"] in on_booking:
            continue
        ids.append(
            await notifications.create(
                s,
                w["userId"],
                "slot_freed",
                "A court just freed up!",
                f"{club['name']} · Court {court['number']} · {when_text(b)}. Everyone on the waitlist got this. "
                "First to book gets it.",
                path=f"/clubs/{club['slug']}/book?date={b['businessDate']}&slot={b['slotStart'].isoformat()}"
                f"&court={court['_id']}",
                data={
                    "clubId": b["clubId"],
                    "clubSlug": club["slug"],
                    "courtId": b["courtId"],
                    "slotStart": b["slotStart"].isoformat(),
                    "businessDate": b["businessDate"],
                },
            )
        )
    await C.waitlist().update_many(query, {"$set": {"notifiedAt": utcnow()}}, session=s)
    return ids


async def cancel_in(
    s: Session,
    booking_id: ObjectId,
    actor: CurrentUser,
    *,
    reason: str | None,
    ip: str | None,
    as_club: bool = False,
) -> tuple[CancelResult, list[ObjectId]]:
    """Cancel inside an existing transaction. Returns the result and notification ids to deliver after commit."""
    ids: list[ObjectId] = []
    b = await C.bookings().find_one({"_id": booking_id}, session=s)
    if not b:
        raise AppError("NOT_FOUND", "That booking doesn't exist.", 404)
    role, _ = viewer_role(b, actor)
    if role == "none":
        raise AppError("NOT_FOUND", "That booking doesn't exist.", 404)
    if role not in ("booker", "manager", "admin") or (as_club and role not in ("manager", "admin")):
        raise AppError("FORBIDDEN", "You can't cancel this booking.", 403)
    now = utcnow()
    if b["status"] != "confirmed":
        raise AppError("ALREADY_CANCELLED", "This booking is no longer active.", 409)
    if b["slotStart"] <= now:
        raise AppError("CONFLICT", "This game has already started. Mark it as a no-show instead.", 409)
    club = await C.clubs().find_one({"_id": b["clubId"]}, session=s) or {}
    court = await C.courts().find_one({"_id": b["courtId"]}, session=s) or {}
    by_role = {"booker": "player", "manager": "club_manager", "admin": "admin"}[role]
    late = by_role == "player" and is_late(b, club, now)
    res = await C.bookings().update_one(
        {"_id": b["_id"], "status": "confirmed"},
        {
            "$set": {
                "status": "cancelled",
                "cancelledAt": now,
                "cancelledBy": actor.id,
                "cancelledByRole": by_role,
                "lateCancellation": late,
                "cancelReason": (reason or None),
                "updatedAt": now,
            }
        },
        session=s,
    )
    if res.modified_count != 1:
        raise AppError("ALREADY_CANCELLED", "This booking is no longer active.", 409)
    refunded = 0 if late else await refund_all(s, b, actor.id)
    if b.get("bookerId") and b.get("source", "app") == "app":
        await C.day_counters().update_one(
            {"_id": f"{b['bookerId']}:{b['businessDate']}", "count": {"$gt": 0}},
            {"$inc": {"count": -1}},
            session=s,
        )
    who = {"player": players_first(b), "club_manager": club.get("name", "The club"), "admin": "PadelHub"}[by_role]
    for p in b["players"]:
        uid = p.get("userId")
        if not uid or uid == actor.id or p["inviteStatus"] not in ("accepted", "pending"):
            continue
        ids.append(
            await notifications.create(
                s,
                uid,
                "booking_cancelled",
                "Your booking was cancelled",
                f"{who} cancelled {club.get('name', '')} · Court {court.get('number', '')} · {when_text(b)}."
                + (f" {fmt_bhd(refunded)} refunded to the card used." if refunded else ""),
                path=f"/b/{b['code']}",
                data={"bookingId": b["_id"]},
            )
        )
    freed = await notify_waitlist(s, b, club, court)
    ids.extend(freed)
    await audit.record(
        s,
        actor_id=actor.id,
        actor_role=actor.role,
        action="booking.cancel",
        collection="bookings",
        document_id=b["_id"],
        summary=f"{b['code']} · {'late' if late else 'on time'} · refunded {fmt_bhd(refunded)}",
        before={"status": "confirmed"},
        after={"status": "cancelled", "late": late, "refunded": refunded, "reason": reason},
        ip=ip,
    )
    b2 = await C.bookings().find_one({"_id": b["_id"]}, session=s) or b
    return CancelResult(b2, late, refunded, len(freed)), ids


async def cancel(
    booking_id: ObjectId, actor: CurrentUser, *, reason: str | None, ip: str | None, as_club: bool = False
) -> CancelResult:
    holder: dict[str, Any] = {}

    async def work(s: Session) -> None:
        holder["r"], holder["ids"] = await cancel_in(s, booking_id, actor, reason=reason, ip=ip, as_club=as_club)

    await run_txn(work)
    await notifications.deliver(holder["ids"])
    result: CancelResult = holder["r"]
    return result


def players_first(b: dict[str, Any]) -> str:
    return str((b["players"][0]["name"].split() or ["The booker"])[0])
