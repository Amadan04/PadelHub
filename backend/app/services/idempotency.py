"""Idempotency keys (BR-35): the same key from the same user within 24 h replays the first response, so a
retried payment never charges twice.

The key is reserved (a pending row, `status` 0) before the work runs, so a duplicate sent while the first request
is still running (double tap, network retry) waits for it and gets the same response instead of racing it (and
seeing, for example, its own booking as "slot taken"). If the first request fails with a server error, the row is
released and a retry runs again."""

import asyncio
import hashlib
import json
from collections.abc import Awaitable, Callable
from datetime import timedelta
from typing import Any

from bson import ObjectId
from fastapi.responses import JSONResponse
from pymongo.errors import DuplicateKeyError

from app.core.errors import AppError, error_body
from app.core.time import utcnow
from app.db import collections as C

PENDING = 0  # `status` of a reserved key whose request is still running
WAIT_SECONDS = 10.0  # how long a duplicate waits for the first request before answering 409 IN_PROGRESS
POLL_SECONDS = 0.05
STALE_AFTER = timedelta(minutes=2)  # a pending row this old belongs to a request that died; it can be taken over


def require_key(key: str | None) -> str:
    if not key or not 8 <= len(key) <= 100:
        raise AppError("BAD_REQUEST", "An Idempotency-Key header (8-100 chars) is required.", 400)
    return key


def request_hash(payload: Any) -> str:
    return hashlib.sha256(json.dumps(payload, sort_keys=True, default=str).encode()).hexdigest()


def _replay(doc: dict[str, Any]) -> JSONResponse:
    return JSONResponse(doc["body"], status_code=doc["status"], headers={"Idempotent-Replay": "true"})


async def _reserve(doc_id: str, rh: str) -> JSONResponse | None:
    """Reserve the key. Returns None when this request owns it, else the response to send."""
    loop = asyncio.get_running_loop()
    deadline = loop.time() + WAIT_SECONDS
    while True:
        try:
            await C.idempotency().insert_one(
                {"_id": doc_id, "requestHash": rh, "status": PENDING, "body": None, "createdAt": utcnow()}
            )
            return None
        except DuplicateKeyError:
            pass
        existing = await C.idempotency().find_one({"_id": doc_id})
        if existing is None:  # released between our insert and read: try to reserve it again
            continue
        if existing["requestHash"] != rh:
            raise AppError("BAD_REQUEST", "This Idempotency-Key was already used for a different request.", 422)
        if existing["status"] != PENDING:
            return _replay(existing)
        if existing["createdAt"] < utcnow() - STALE_AFTER:  # the client is tz-aware
            await C.idempotency().delete_one({"_id": doc_id, "status": PENDING, "createdAt": existing["createdAt"]})
            continue
        if loop.time() >= deadline:
            raise AppError(
                "IDEMPOTENCY_IN_PROGRESS",
                "This request is still being processed. Check your bookings before trying again.",
                409,
            )
        await asyncio.sleep(POLL_SECONDS)


async def run(
    user_id: ObjectId,
    key: str | None,
    payload: Any,
    fn: Callable[[], Awaitable[tuple[int, Any]]],
) -> JSONResponse:
    """Run `fn` once per (user, key). Replays stored successes and 4xx errors."""
    key = require_key(key)
    doc_id = f"{user_id}:{key}"
    rh = request_hash(payload)
    replay = await _reserve(doc_id, rh)
    if replay is not None:
        return replay
    try:
        status, body = await fn()
    except AppError as exc:
        if exc.status >= 500:
            await C.idempotency().delete_one({"_id": doc_id, "status": PENDING})
            raise
        status, body = exc.status, error_body(exc.code, exc.message, exc.details)
    except BaseException:
        await C.idempotency().delete_one({"_id": doc_id, "status": PENDING})
        raise
    await C.idempotency().update_one(
        {"_id": doc_id, "status": PENDING}, {"$set": {"status": status, "body": body, "createdAt": utcnow()}}
    )
    return JSONResponse(body, status_code=status)
