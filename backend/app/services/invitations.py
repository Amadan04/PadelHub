"""Invitations: accept, decline, leave, add, withdraw, email invites and claiming (UC4: FR09; BR-31, BR-43, BR-44)."""

from typing import Any

from bson import ObjectId

from app.auth.deps import CurrentUser
from app.core.errors import AppError
from app.core.money import fmt_bhd, to_d128
from app.core.security import sha256
from app.core.time import utcnow
from app.db import collections as C
from app.db.transactions import Session, run_txn
from app.models.bookings import InviteeIn
from app.payments import gateway
from app.services import audit, charges, notifications
from app.services.booking_money import apply_recalc, ensure_open, is_active
from app.services.bookings import player_doc, resolve_invitees, send_email_invite, viewer_role, when_text
from app.services.splits import owes
from app.services.users import first_name

MAX_PLAYERS = 4


async def _find_invitation(invitation_id: ObjectId, s: Session | None = None) -> tuple[dict[str, Any], int]:
    b = await C.bookings().find_one({"players.invitationId": invitation_id}, session=s)
    if not b:
        raise AppError("NOT_FOUND", "That invitation doesn't exist.", 404)
    idx = next(i for i, p in enumerate(b["players"]) if p.get("invitationId") == invitation_id)
    return b, idx


async def _set_action(s: Session, user_id: ObjectId, invitation_id: ObjectId, state: str) -> None:
    await C.notifications().update_many(
        {"userId": user_id, "data.invitationId": invitation_id},
        {"$set": {"actionState": state, "read": True}},
        session=s,
    )


async def get_invitation(invitation_id: ObjectId, user: CurrentUser) -> tuple[dict[str, Any], int]:
    b, idx = await _find_invitation(invitation_id)
    if b["players"][idx].get("userId") != user.id:
        raise AppError("NOT_FOUND", "That invitation doesn't exist.", 404)
    return b, idx


async def respond(
    invitation_id: ObjectId,
    user: CurrentUser,
    *,
    accept: bool,
    pay_now: bool,
    card_token: str | None,
    ip: str | None,
) -> dict[str, Any]:
    ids: list[ObjectId] = []
    result: dict[str, Any] = {}
    seen: dict[str, ObjectId] = {}

    async def work(s: Session) -> None:
        nonlocal result
        ids.clear()
        b, idx = await _find_invitation(invitation_id, s)
        seen["bookingId"] = b["_id"]
        p = b["players"][idx]
        if p.get("userId") != user.id:
            raise AppError("NOT_FOUND", "That invitation doesn't exist.", 404)
        if p["inviteStatus"] != "pending":
            raise AppError("CONFLICT", "You already answered this invitation.", 409)
        ensure_open(b)
        now = utcnow()
        status = "accepted" if accept else "declined"
        res = await C.bookings().update_one(
            {"_id": b["_id"], f"players.{idx}.inviteStatus": "pending"},
            {
                "$set": {
                    f"players.{idx}.inviteStatus": status,
                    f"players.{idx}.respondedAt": now,
                    "updatedAt": now,
                }
            },
            session=s,
        )
        if res.modified_count != 1:
            raise AppError("CONFLICT", "You already answered this invitation.", 409)
        p["inviteStatus"] = status
        if not accept:
            await apply_recalc(s, b)
        elif pay_now:
            if b["payMode"] != "share_card" or not card:
                raise AppError("BAD_REQUEST", "Card payment isn't needed for this booking.", 400)
            amount = owes(p["shareFils"], p["paidFils"], p["coveredByBooker"])
            if amount > 0:
                ch = card.charge(amount)  # a re-run of this callback reuses the charge
                await C.bookings().update_one(
                    {"_id": b["_id"]}, {"$inc": {f"players.{idx}.paidFils": amount}}, session=s
                )
                await C.payments().insert_one(
                    {
                        "bookingId": b["_id"],
                        "clubId": b["clubId"],
                        "payerId": user.id,
                        "playerIndex": idx,
                        "type": "charge",
                        "amount": to_d128(amount),
                        "method": "card",
                        "card": {"brand": ch.brand, "last4": ch.last4},
                        "gatewayRef": ch.ref,
                        "refundOf": None,
                        "allocations": [{"playerIndex": idx, "amount": amount}],
                        "createdBy": user.id,
                        "createdAt": now,
                    },
                    session=s,
                )
        await _set_action(s, user.id, invitation_id, status)
        if b.get("bookerId"):
            title = f"{first_name(user.name)} is in" if accept else f"{first_name(user.name)} can't make it"
            body = (
                f"{when_text(b)} · {b['code']}"
                if accept
                else f"{when_text(b)} · {b['code']}. Invite someone else; shares were updated."
            )
            ids.append(
                await notifications.create(
                    s,
                    b["bookerId"],
                    "invite_accepted" if accept else "invite_declined",
                    title,
                    body,
                    path=f"/b/{b['code']}",
                    data={"bookingId": b["_id"]},
                )
            )
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action=f"invitation.{status}",
            collection="bookings",
            document_id=b["_id"],
            summary=b["code"],
            ip=ip,
        )
        result = {"bookingId": b["_id"]}

    card = gateway.ChargeOnce(card_token, user.id) if card_token else None
    try:
        await run_txn(work)
    except BaseException:
        # the commit may have gone through although the driver reported an error: refund only if it didn't
        if not await charges.void_unless_committed(card, seen.get("bookingId")):
            raise
        result = {"bookingId": seen["bookingId"]}
    await notifications.deliver(ids)
    return result


async def leave(booking_id: ObjectId, user: CurrentUser, ip: str | None) -> None:
    """An invitee who hasn't paid can leave (BR-43); their share moves to the others."""
    ids: list[ObjectId] = []

    async def work(s: Session) -> None:
        ids.clear()
        b = await C.bookings().find_one({"_id": booking_id}, session=s)
        if not b:
            raise AppError("NOT_FOUND", "That booking doesn't exist.", 404)
        role, idx = viewer_role(b, user)
        if role != "invitee" or idx is None:
            raise AppError("FORBIDDEN", "Only invited players can leave a game.", 403)
        p = b["players"][idx]
        ensure_open(b)
        if not is_active(p):
            raise AppError("CONFLICT", "You're not on this game any more.", 409)
        if p["paidFils"] > 0:
            raise AppError("CONFLICT", "You've paid for this game. Ask the booker to cancel instead.", 409)
        await C.bookings().update_one(
            {"_id": b["_id"]},
            {"$set": {f"players.{idx}.inviteStatus": "declined", f"players.{idx}.respondedAt": utcnow()}},
            session=s,
        )
        p["inviteStatus"] = "declined"
        await apply_recalc(s, b)
        if b.get("bookerId"):
            ids.append(
                await notifications.create(
                    s,
                    b["bookerId"],
                    "invite_declined",
                    f"{first_name(user.name)} left the game",
                    f"{when_text(b)} · {b['code']}. Shares were updated.",
                    path=f"/b/{b['code']}",
                    data={"bookingId": b["_id"]},
                )
            )
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="invitation.leave",
            collection="bookings",
            document_id=b["_id"],
            summary=b["code"],
            ip=ip,
        )

    await run_txn(work)
    await notifications.deliver(ids)


async def add_invitee(booking_id: ObjectId, user: CurrentUser, invitee: InviteeIn, ip: str | None) -> None:
    ids: list[ObjectId] = []
    email_to: list[tuple[str, int]] = []
    holder: dict[str, Any] = {}

    async def work(s: Session) -> None:
        ids.clear()
        email_to.clear()
        b = await C.bookings().find_one({"_id": booking_id}, session=s)
        if not b or viewer_role(b, user)[0] != "booker":
            raise AppError("NOT_FOUND", "That booking doesn't exist.", 404)
        ensure_open(b)
        active = [p for p in b["players"] if is_active(p)]
        if len(active) >= MAX_PLAYERS:
            raise AppError("CONFLICT", "This game already has 4 players.", 409)
        [inv] = await resolve_invitees(user, [invitee])
        if inv["userId"] and any(p.get("userId") == inv["userId"] and is_active(p) for p in b["players"]):
            raise AppError("CONFLICT", "That player is already on this game.", 409)
        if inv["email"] and any(p.get("email") == inv["email"] and is_active(p) for p in b["players"]):
            raise AppError("CONFLICT", "That player is already invited.", 409)
        p = player_doc(
            user_id=inv["userId"],
            email=inv["email"],
            name=inv["name"],
            role="invitee",
            status="pending",
            share=0,
        )
        p["coveredByBooker"] = b["payMode"] == "full_card"
        b["players"].append(p)
        idx = len(b["players"]) - 1
        await C.bookings().update_one({"_id": b["_id"]}, {"$push": {"players": p}}, session=s)
        await apply_recalc(s, b)
        if inv["userId"]:
            share_txt = (
                "paid by " + first_name(user.name)
                if p["coveredByBooker"]
                else f"your share {fmt_bhd(b['players'][idx]['shareFils'])}"
            )
            ids.append(
                await notifications.create(
                    s,
                    inv["userId"],
                    "invite_received",
                    f"{first_name(user.name)} invited you to play",
                    f"{when_text(b)} · {share_txt}",
                    path="/alerts",
                    data={"bookingId": b["_id"], "playerIndex": idx, "invitationId": p["invitationId"]},
                )
            )
        else:
            email_to.append((inv["email"], idx))
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="invitation.add",
            collection="bookings",
            document_id=b["_id"],
            summary=f"{b['code']} · {inv['name']}",
            ip=ip,
        )
        holder["b"] = b

    await run_txn(work)
    await notifications.deliver(ids)
    if email_to:
        b = holder["b"]
        club = await C.clubs().find_one({"_id": b["clubId"]}) or {}
        court = await C.courts().find_one({"_id": b["courtId"]}) or {}
        for addr, idx in email_to:
            await send_email_invite(b, idx, addr, user.name, club, court)


async def withdraw(booking_id: ObjectId, user: CurrentUser, index: int, ip: str | None) -> None:
    """The booker withdraws an invite that hasn't been paid (pending or declined)."""

    async def work(s: Session) -> None:
        b = await C.bookings().find_one({"_id": booking_id}, session=s)
        if not b or viewer_role(b, user)[0] != "booker":
            raise AppError("NOT_FOUND", "That booking doesn't exist.", 404)
        ensure_open(b)
        if index <= 0 or index >= len(b["players"]):
            raise AppError("NOT_FOUND", "That player isn't on this booking.", 404)
        p = b["players"][index]
        if p["paidFils"] > 0 or p["inviteStatus"] == "accepted":
            raise AppError("CONFLICT", "Only unanswered or declined invites can be withdrawn.", 409)
        await C.bookings().update_one(
            {"_id": b["_id"]}, {"$set": {f"players.{index}.inviteStatus": "expired"}}, session=s
        )
        p["inviteStatus"] = "expired"
        await apply_recalc(s, b)
        if p.get("invitationId") and p.get("userId"):
            await _set_action(s, p["userId"], p["invitationId"], "done")
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="invitation.withdraw",
            collection="bookings",
            document_id=b["_id"],
            summary=f"{b['code']} · {p['name']}",
            ip=ip,
        )

    await run_txn(work)


async def claim_preview(raw: str) -> dict[str, Any]:
    tok = await C.tokens().find_one({"tokenHash": sha256(raw), "type": "invite"})
    if not tok or tok.get("usedAt") or tok["expiresAt"] <= utcnow():
        raise AppError("LINK_EXPIRED", "This game has already started or the invite was withdrawn.", 410)
    b = await C.bookings().find_one({"_id": tok["bookingId"]})
    if not b or b["status"] != "confirmed" or b["slotStart"] <= utcnow():
        raise AppError("LINK_EXPIRED", "This game has already started or the invite was withdrawn.", 410)
    p = b["players"][tok["playerIndex"]]
    if p["inviteStatus"] != "pending":
        raise AppError("LINK_EXPIRED", "This game has already started or the invite was withdrawn.", 410)
    club = await C.clubs().find_one({"_id": b["clubId"]}) or {}
    court = await C.courts().find_one({"_id": b["courtId"]}) or {}
    has_account = await C.users().count_documents({"email": tok["email"]}) > 0
    return {
        "booking": b,
        "player": p,
        "index": tok["playerIndex"],
        "club": club,
        "court": court,
        "email": tok["email"],
        "hasAccount": has_account,
        "token": tok,
    }


async def attach_invite_token(raw: str, user: dict[str, Any]) -> ObjectId | None:
    """Link an email invite to an account (after sign-up or login). Returns the invitation id."""
    try:
        info = await claim_preview(raw)
    except AppError:
        return None
    b, idx, p = info["booking"], info["index"], info["player"]
    if user["role"] != "player" or any(x.get("userId") == user["_id"] for x in b["players"]):
        return None
    out: dict[str, ObjectId] = {}

    async def work(s: Session) -> None:
        res = await C.bookings().update_one(
            {"_id": b["_id"], f"players.{idx}.userId": None, f"players.{idx}.inviteStatus": "pending"},
            {
                "$set": {
                    f"players.{idx}.userId": user["_id"],
                    f"players.{idx}.name": user["name"],
                    f"players.{idx}.email": None,
                }
            },
            session=s,
        )
        if res.modified_count != 1:
            return
        await C.tokens().update_one({"_id": info["token"]["_id"]}, {"$set": {"usedAt": utcnow()}}, session=s)
        booker = b["players"][0]["name"]
        share_txt = "paid by " + first_name(booker) if p["coveredByBooker"] else f"your share {fmt_bhd(p['shareFils'])}"
        out["n"] = await notifications.create(
            s,
            user["_id"],
            "invite_received",
            f"{first_name(booker)} invited you to play",
            f"{info['club'].get('name', '')} · Court {info['court'].get('number', '')} · {when_text(b)} · {share_txt}",
            path="/alerts",
            data={"bookingId": b["_id"], "playerIndex": idx, "invitationId": p["invitationId"]},
        )
        out["inv"] = p["invitationId"]

    await run_txn(work)
    if "n" in out:
        await notifications.deliver([out["n"]])
    return out.get("inv")
