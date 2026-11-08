"""In-app notifications + email (UC7, FR15, BR-70..BR-72).

`create()` runs inside the caller's transaction, so a notification exists exactly when its event happened.
`deliver()` runs after commit: it emails users who allow it, and never fails the request.
"""

from datetime import datetime
from typing import Any
from urllib.parse import quote

from bson import ObjectId

from app.core.time import iso_z, utcnow
from app.db import collections as C
from app.db.transactions import Session
from app.services import email, templates

# Event types (BR-70). Security emails (verify/reset) are sent by the auth service, not here.
TYPES = {
    "booking_confirmed",
    "invite_received",
    "invite_accepted",
    "invite_declined",
    "booking_cancelled",
    "slot_freed",
    "payment_reminder",
    "share_paid",
    "review_prompt",
    "club_approved",
    "club_rejected",
    "club_suspended",
    "account_status",
    "review_removed",
}
ACTIONABLE = {"invite_received"}


def freed_link(
    club: dict[str, Any], court: dict[str, Any], start: datetime, business_date: str
) -> tuple[str, dict[str, Any]]:
    """`slot_freed` deep link straight into checkout (1f: court *number*, slot as UTC "Z"), plus its data."""
    slot = iso_z(start)
    path = f"/clubs/{club['slug']}/book?date={business_date}&slot={quote(slot)}&court={court['number']}"
    data = {
        "clubId": club["_id"],
        "clubSlug": club["slug"],
        "clubName": club["name"],
        "courtId": court["_id"],
        "courtNumber": court["number"],
        "slotStart": slot,
        "businessDate": business_date,
    }
    return path, data


async def create(
    session: Session | None,
    user_id: ObjectId,
    type_: str,
    title: str,
    body: str,
    *,
    path: str | None = None,
    data: dict[str, Any] | None = None,
) -> ObjectId:
    assert type_ in TYPES, type_
    nid = ObjectId()
    doc = {
        "_id": nid,
        "userId": user_id,
        "type": type_,
        "title": title[:140],
        "body": body[:600],
        "data": {**(data or {}), "path": path},
        "actionState": "pending" if type_ in ACTIONABLE else None,
        "read": False,
        "emailStatus": "pending",
        "createdAt": utcnow(),
    }
    await C.notifications().insert_one(doc, session=session)
    return nid


async def deliver(ids: list[ObjectId]) -> None:
    """Send emails for freshly committed notifications (after the transaction)."""
    if not ids:
        return
    async for n in C.notifications().find({"_id": {"$in": ids}, "emailStatus": "pending"}):
        user = await C.users().find_one({"_id": n["userId"]}, {"email": 1, "prefs": 1, "status": 1})
        if not user or user.get("status") != "active" or not (user.get("prefs") or {}).get("emailNotifications", True):
            await C.notifications().update_one({"_id": n["_id"]}, {"$set": {"emailStatus": "skipped"}})
            continue
        subject, text, html = templates.event(n["type"], n["title"], n["body"], n.get("data") or {})
        ok = await email.send_email(user["email"], subject, text, html)
        await C.notifications().update_one({"_id": n["_id"]}, {"$set": {"emailStatus": "sent" if ok else "failed"}})


async def email_address(address: str, title: str, body: str, path: str | None) -> bool:
    """Email someone without an account (e.g. an invite by email)."""
    subject, text, html = templates.event("invite_email", title, body, {"path": path})
    return await email.send_email(address, subject, text, html)


def out(n: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(n["_id"]),
        "type": n["type"],
        "title": n["title"],
        "body": n["body"],
        "data": {k: (str(v) if isinstance(v, ObjectId) else v) for k, v in (n.get("data") or {}).items()},
        "actionState": n.get("actionState"),
        "read": n["read"],
        "createdAt": n["createdAt"].isoformat().replace("+00:00", "Z"),
    }
