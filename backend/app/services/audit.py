"""Audit log (FR23, BR-102). Every create/update/delete on users, clubs, courts, bookings, payments and
review moderation is recorded inside the same transaction as the change."""

from typing import Any

from bson import ObjectId

from app.core.time import utcnow
from app.db import collections as C
from app.db.transactions import Session

REDACT_KEYS = {"passwordHash", "refreshTokenHash", "tokenHash", "failedLogins", "lockUntil", "tokenVersion"}
SYSTEM = "system"


def redact(doc: dict[str, Any] | None) -> dict[str, Any] | None:
    """Drop secrets and mask phone numbers (keep last 4 digits)."""
    if doc is None:
        return None
    out: dict[str, Any] = {}
    for key, value in doc.items():
        if key in REDACT_KEYS:
            continue
        if key == "phone" and isinstance(value, str) and len(value) > 4:
            out[key] = "•" * (len(value) - 4) + value[-4:]
        elif isinstance(value, dict):
            out[key] = redact(value)
        else:
            out[key] = value
    return out


async def record(
    session: Session | None,
    *,
    actor_id: ObjectId | str,
    actor_role: str,
    action: str,
    collection: str,
    document_id: ObjectId | str | None,
    summary: str | None = None,
    before: dict[str, Any] | None = None,
    after: dict[str, Any] | None = None,
    ip: str | None = None,
) -> None:
    await C.audit_logs().insert_one(
        {
            "actorId": actor_id,
            "actorRole": actor_role,
            "action": action,
            "collection": collection,
            "documentId": document_id,
            "summary": summary[:300] if summary else None,
            "before": redact(before),
            "after": redact(after),
            "ip": ip,
            "timestamp": utcnow(),
        },
        session=session,
    )
