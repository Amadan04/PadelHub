"""Profile pictures (FR24, P-27).

The browser crops and shrinks the photo to a 256 px square before upload, so the API only stores small images:
at most 100 KB of WebP, JPEG or PNG, checked by their first bytes, not by what the client claims. Pictures live
in their own `avatars` collection (one per user, `_id` = the user's id) so the users document that every request
reads stays small; `users.avatarUpdatedAt` tells clients a picture exists and changes when it is replaced.
Only the owner reads it back (GET /me/avatar).
"""

import base64
import binascii
import re
from datetime import datetime
from typing import Any

from bson import Binary

from app.auth.deps import CurrentUser
from app.core.errors import AppError
from app.core.time import utcnow
from app.db import collections as C
from app.db.transactions import Session, run_txn

MAX_BYTES = 100 * 1024
TYPES = ("image/webp", "image/jpeg", "image/png")
_DATA_URL = re.compile(r"^data:(image/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$")


def _bad(message: str) -> AppError:
    return AppError("VALIDATION_ERROR", message, 422, {"fields": [{"field": "image", "message": message}]})


def sniff(data: bytes) -> str | None:
    """The real image type from the file's magic bytes."""
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    if data[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    return None


def decode(data_url: str) -> tuple[bytes, str]:
    m = _DATA_URL.match(data_url)
    if not m:
        raise _bad("Upload a WebP, JPEG or PNG picture.")
    try:
        data = base64.b64decode(m.group(2), validate=True)
    except (binascii.Error, ValueError):
        raise _bad("That picture couldn't be read.") from None
    if not data:
        raise _bad("That picture is empty.")
    if len(data) > MAX_BYTES:
        raise _bad("That picture is too large (100 KB at most).")
    kind = sniff(data)
    if kind is None or kind != m.group(1):
        raise _bad("Upload a WebP, JPEG or PNG picture.")
    return data, kind


async def set_avatar(user: CurrentUser, data_url: str) -> dict[str, Any]:
    data, kind = decode(data_url)
    now = utcnow()
    # MongoDB keeps milliseconds; the value returned now must equal the one read back later
    now = now.replace(microsecond=now.microsecond // 1000 * 1000)

    async def txn(s: Session) -> None:
        await C.avatars().replace_one(
            {"_id": user.id},
            {"image": Binary(data), "contentType": kind, "size": len(data), "updatedAt": now},
            upsert=True,
            session=s,
        )
        await C.users().update_one({"_id": user.id}, {"$set": {"avatarUpdatedAt": now, "updatedAt": now}}, session=s)

    await run_txn(txn)
    return {**user.doc, "avatarUpdatedAt": now, "updatedAt": now}


async def remove_avatar(user: CurrentUser) -> dict[str, Any]:
    now = utcnow()

    async def txn(s: Session) -> None:
        await C.avatars().delete_one({"_id": user.id}, session=s)
        await C.users().update_one({"_id": user.id}, {"$set": {"avatarUpdatedAt": None, "updatedAt": now}}, session=s)

    await run_txn(txn)
    return {**user.doc, "avatarUpdatedAt": None, "updatedAt": now}


async def get_avatar(user: CurrentUser) -> tuple[bytes, str, datetime]:
    doc = await C.avatars().find_one({"_id": user.id})
    if not doc:
        raise AppError("NOT_FOUND", "No profile picture.", 404)
    return bytes(doc["image"]), doc["contentType"], doc["updatedAt"]
