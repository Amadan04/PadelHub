"""Typed accessors for every collection, so names are never typed as strings elsewhere."""

from typing import Any

from bson import ObjectId
from bson.errors import InvalidId
from pymongo.asynchronous.collection import AsyncCollection

from app.core.errors import AppError
from app.db.client import get_db

Doc = dict[str, Any]


def _c(name: str) -> AsyncCollection[Doc]:
    return get_db()[name]


def users() -> AsyncCollection[Doc]:
    return _c("users")


def sessions() -> AsyncCollection[Doc]:
    return _c("sessions")


def tokens() -> AsyncCollection[Doc]:
    return _c("tokens")


def clubs() -> AsyncCollection[Doc]:
    return _c("clubs")


def courts() -> AsyncCollection[Doc]:
    return _c("courts")


def bookings() -> AsyncCollection[Doc]:
    return _c("bookings")


def payments() -> AsyncCollection[Doc]:
    return _c("payments")


def waitlist() -> AsyncCollection[Doc]:
    return _c("waitlist_entries")


def notifications() -> AsyncCollection[Doc]:
    return _c("notifications")


def avatars() -> AsyncCollection[Doc]:
    return _c("avatars")


def reviews() -> AsyncCollection[Doc]:
    return _c("reviews")


def audit_logs() -> AsyncCollection[Doc]:
    return _c("audit_logs")


def day_counters() -> AsyncCollection[Doc]:
    return _c("booking_day_counters")


def idempotency() -> AsyncCollection[Doc]:
    return _c("idempotency_keys")


def oid(value: str | ObjectId, what: str = "resource") -> ObjectId:
    """Parse an id from a path/body; invalid ids are a 404 (never a 500)."""
    if isinstance(value, ObjectId):
        return value
    try:
        return ObjectId(value)
    except (InvalidId, TypeError) as exc:
        raise AppError("NOT_FOUND", f"That {what} doesn't exist.", 404) from exc
