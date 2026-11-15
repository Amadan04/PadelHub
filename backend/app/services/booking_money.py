"""Share payments, "paid at club" marks and share recalculation (UC4: FR10; BR-41..BR-43, BR-47)."""

from typing import Any

from bson import ObjectId

from app.auth.deps import CurrentUser
from app.core.errors import AppError
from app.core.money import fils_from_decimal, fmt_bhd, to_d128
from app.core.time import utcnow
from app.db import collections as C
from app.db.transactions import Session, run_txn
from app.payments import gateway
from app.services import audit, charges, notifications
from app.services.bookings import viewer_role
from app.services.splits import SplitPlayer, owes, recalc
from app.services.users import first_name

ACTIVE = ("accepted", "pending")


def is_active(p: dict[str, Any]) -> bool:
    return p["inviteStatus"] in ACTIVE


def new_shares(b: dict[str, Any]) -> list[int]:
    price = fils_from_decimal(b["price"])
    return recalc(
        price,
        [SplitPlayer(p["paidFils"], p["shareFils"], is_active(p), p["coveredByBooker"]) for p in b["players"]],
    )


async def apply_recalc(s: Session, b: dict[str, Any]) -> list[int]:
    shares = new_shares(b)
    await C.bookings().update_one(
        {"_id": b["_id"]},
        {"$set": {**{f"players.{i}.shareFils": v for i, v in enumerate(shares)}, "updatedAt": utcnow()}},
        session=s,
    )
    for i, v in enumerate(shares):
        b["players"][i]["shareFils"] = v
    return shares


def ensure_open(b: dict[str, Any]) -> None:
    if b["status"] != "confirmed" or b["slotStart"] <= utcnow():
        raise AppError("CONFLICT", "This booking can't be changed any more.", 409)


async def _load(booking_id: ObjectId, s: Session | None = None) -> dict[str, Any]:
    b = await C.bookings().find_one({"_id": booking_id}, session=s)
    if not b:
        raise AppError("NOT_FOUND", "That booking doesn't exist.", 404)
    return b


async def pay(
    booking_id: ObjectId, user: CurrentUser, player_index: int | str, card_token: str, ip: str | None
) -> None:
    """Pay your own share by card, or (booker) pay everything still owed (BR-41, D1a)."""

    async def work(s: Session) -> None:
        b = await _load(booking_id, s)
        role, my_index = viewer_role(b, user)
        ensure_open(b)
        if player_index == "all":
            if role != "booker":
                raise AppError("FORBIDDEN", "Only the booker can pay for everyone.", 403)
            targets = [i for i, p in enumerate(b["players"]) if is_active(p)]
        else:
            if my_index is None or player_index != my_index:
                raise AppError("FORBIDDEN", "You can only pay your own share.", 403)
            targets = [int(player_index)]
        allocations = []
        for i in targets:
            p = b["players"][i]
            amount = owes(p["shareFils"], p["paidFils"], p["coveredByBooker"])
            if amount > 0:
                allocations.append({"playerIndex": i, "amount": amount})
        total = sum(a["amount"] for a in allocations)
        if total <= 0:
            raise AppError("CONFLICT", "Nothing is owed.", 409)
        ch = card.charge(total)  # a re-run of this callback reuses the charge
        for a in allocations:
            res = await C.bookings().update_one(
                {
                    "_id": b["_id"],
                    "status": "confirmed",
                    f"players.{a['playerIndex']}.paidFils": b["players"][a["playerIndex"]]["paidFils"],
                },
                {
                    "$inc": {f"players.{a['playerIndex']}.paidFils": a["amount"]},
                    "$set": {"updatedAt": utcnow()},
                },
                session=s,
            )
            if res.modified_count != 1:
                raise AppError("CONFLICT", "This booking just changed. Try again.", 409)
        await C.payments().insert_one(
            {
                "bookingId": b["_id"],
                "clubId": b["clubId"],
                "payerId": user.id,
                "playerIndex": my_index,
                "type": "charge",
                "amount": to_d128(total),
                "method": "card",
                "card": {"brand": ch.brand, "last4": ch.last4},
                "gatewayRef": ch.ref,
                "refundOf": None,
                "allocations": allocations,
                "createdBy": user.id,
                "createdAt": utcnow(),
            },
            session=s,
        )
        if role != "booker" and b.get("bookerId"):
            ids.append(
                await notifications.create(
                    s,
                    b["bookerId"],
                    "share_paid",
                    f"{first_name(user.name)} paid their share",
                    f"{fmt_bhd(total)} paid by card for {b['code']}.",
                    path=f"/b/{b['code']}",
                    data={"bookingId": b["_id"]},
                )
            )
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="payment.charge",
            collection="payments",
            document_id=b["_id"],
            summary=f"{b['code']} · {fmt_bhd(total)}",
            after={"allocations": allocations},
            ip=ip,
        )

    ids: list[ObjectId] = []
    card = gateway.ChargeOnce(card_token, user.id)
    try:
        await run_txn(work)
    except BaseException:
        # the commit may have gone through although the driver reported an error: refund only if it didn't
        if not await charges.void_unless_committed(card, booking_id):
            raise
    await notifications.deliver(ids)


async def mark_cash(booking_id: ObjectId, user: CurrentUser, index: int, paid: bool, ip: str | None) -> None:
    """BR-42: the booker or the club's manager marks a share paid at the club (or undoes it)."""

    async def work(s: Session) -> None:
        b = await _load(booking_id, s)
        role, _ = viewer_role(b, user)
        if role not in ("booker", "manager"):
            raise AppError("FORBIDDEN", "Only the booker or the club can mark payments.", 403)
        if b["status"] not in ("confirmed", "completed"):
            raise AppError("CONFLICT", "This booking can't be changed any more.", 409)
        if not 0 <= index < len(b["players"]):
            raise AppError("NOT_FOUND", "That player isn't on this booking.", 404)
        p = b["players"][index]
        if p["coveredByBooker"] or not is_active(p):
            raise AppError("CONFLICT", "There's nothing to mark for this player.", 409)
        if paid:
            amount = owes(p["shareFils"], p["paidFils"], False)
            if amount <= 0:
                raise AppError("CONFLICT", "This share is already paid.", 409)
            inc, kind = amount, "cash"
        else:
            amount = int(p.get("cashFils", 0))
            if amount <= 0:
                raise AppError("CONFLICT", "No cash payment to undo. Card payments can't be unmarked.", 409)
            inc, kind = -amount, "cash_reversal"
        res = await C.bookings().update_one(
            {"_id": b["_id"], f"players.{index}.paidFils": p["paidFils"]},
            {
                "$inc": {f"players.{index}.paidFils": inc, f"players.{index}.cashFils": inc},
                "$set": {"updatedAt": utcnow()},
            },
            session=s,
        )
        if res.modified_count != 1:
            raise AppError("CONFLICT", "This booking just changed. Try again.", 409)
        await C.payments().insert_one(
            {
                "bookingId": b["_id"],
                "clubId": b["clubId"],
                "payerId": p.get("userId"),
                "playerIndex": index,
                "type": kind,
                "amount": to_d128(amount),
                "method": "cash",
                "card": None,
                "gatewayRef": None,
                "refundOf": None,
                "allocations": [{"playerIndex": index, "amount": amount}],
                "createdBy": user.id,
                "createdAt": utcnow(),
            },
            session=s,
        )
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action=f"payment.{kind}",
            collection="payments",
            document_id=b["_id"],
            summary=f"{b['code']} · {p['name']} · {fmt_bhd(amount)}",
            ip=ip,
        )

    await run_txn(work)
