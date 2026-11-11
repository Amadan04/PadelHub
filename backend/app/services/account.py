"""Delete account (NFR11, BR-112).

Blocked while the player is the booker of an upcoming booking (the UI offers to cancel those first, normal
rules apply). Otherwise the user is anonymised in one transaction: identity fields become tombstones, the
password hash and every session/token go, pending invites are declined (shares recalculated, BR-43), waitlist
entries and notifications are removed, and their name on bookings becomes "Deleted user". Reviews stay and show
"Former player"; payments and audit entries keep only the user id.
"""

import asyncio
from typing import Any

from app.auth.deps import CurrentUser
from app.core.errors import AppError
from app.core.security import verify_password
from app.core.time import utcnow
from app.db import collections as C
from app.db.transactions import Session, run_txn
from app.services import audit, booking_money

DELETED_NAME = "Deleted user"


def tombstone(user_id: Any) -> dict[str, Any]:
    uid = str(user_id)
    return {
        "name": DELETED_NAME,
        "email": f"deleted+{uid}@deleted.invalid",
        "username": f"deleted_{uid}",
        "phone": f"deleted:{uid}",
        "passwordHash": "!",  # matches no password
        "emailVerified": False,
        "clubId": None,
        "prefs": {"emailNotifications": False, "reduceMotion": None},
        "avatarUpdatedAt": None,
    }


async def delete_account(user: CurrentUser, password: str, ip: str | None) -> None:
    if user.role != "player":
        raise AppError("FORBIDDEN", "Club managers and admins are removed by a PadelHub admin.", 403)
    ok = await asyncio.to_thread(verify_password, password, user.doc["passwordHash"])
    if not ok:
        raise AppError(
            "INVALID_CREDENTIALS",
            "That's not your password.",
            400,
            {"fields": [{"field": "password", "message": "That's not your password."}]},
        )
    now = utcnow()
    upcoming = await C.bookings().count_documents(
        {"bookerId": user.id, "status": "confirmed", "slotStart": {"$gt": now}}
    )
    if upcoming:
        raise AppError(
            "HAS_UPCOMING_BOOKINGS",
            f"Cancel your {upcoming} upcoming booking{'s' if upcoming != 1 else ''} first.",
            409,
            {"count": upcoming},
        )

    async def txn(s: Session) -> None:
        # pending invites on games that haven't started: declined, shares recalculated
        async for b in C.bookings().find(
            {
                "status": "confirmed",
                "slotStart": {"$gt": now},
                "players": {"$elemMatch": {"userId": user.id, "inviteStatus": "pending"}},
            },
            session=s,
        ):
            idx = next(i for i, p in enumerate(b["players"]) if p.get("userId") == user.id)
            await C.bookings().update_one(
                {"_id": b["_id"]}, {"$set": {f"players.{idx}.inviteStatus": "declined"}}, session=s
            )
            b["players"][idx]["inviteStatus"] = "declined"
            await booking_money.apply_recalc(s, b)
        await C.bookings().update_many(
            {"players.userId": user.id},
            {"$set": {"players.$[me].name": DELETED_NAME, "players.$[me].email": None}},
            array_filters=[{"me.userId": user.id}],
            session=s,
        )
        await C.users().update_one(
            {"_id": user.id},
            {
                "$set": {**tombstone(user.id), "status": "deleted", "deletedAt": now, "updatedAt": now},
                "$inc": {"tokenVersion": 1},
            },
            session=s,
        )
        await C.sessions().delete_many({"userId": user.id}, session=s)
        await C.tokens().delete_many({"userId": user.id}, session=s)
        await C.waitlist().delete_many({"userId": user.id}, session=s)
        await C.notifications().delete_many({"userId": user.id}, session=s)
        await C.avatars().delete_one({"_id": user.id}, session=s)
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="user.deleted",
            collection="users",
            document_id=user.id,
            summary="Account deleted by its owner and anonymised (BR-112)",
            ip=ip,
        )

    await run_txn(txn)
