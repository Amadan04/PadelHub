"""Idempotency keys (BR-35): the same key from the same user within 24 h replays the first response, so a
retried payment never charges twice."""

import contextlib
import hashlib
import json
from collections.abc import Awaitable, Callable
from typing import Any

from bson import ObjectId
from fastapi.responses import JSONResponse
from pymongo.errors import DuplicateKeyError

from app.core.errors import AppError, error_body
from app.core.time import utcnow
from app.db import collections as C


def require_key(key: str | None) -> str:
    if not key or not 8 <= len(key) <= 100:
        raise AppError("BAD_REQUEST", "An Idempotency-Key header (8-100 chars) is required.", 400)
    return key


def request_hash(payload: Any) -> str:
    return hashlib.sha256(json.dumps(payload, sort_keys=True, default=str).encode()).hexdigest()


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
    existing = await C.idempotency().find_one({"_id": doc_id})
    if existing:
        if existing["requestHash"] != rh:
            raise AppError(
                "BAD_REQUEST", "This Idempotency-Key was already used for a different request.", 422
            )
        return JSONResponse(
            existing["body"], status_code=existing["status"], headers={"Idempotent-Replay": "true"}
        )
    try:
        status, body = await fn()
    except AppError as exc:
        if exc.status >= 500:
            raise
        status, body = exc.status, error_body(exc.code, exc.message, exc.details)
    # A parallel request with the same key may have finished first; both responses are equivalent.
    with contextlib.suppress(DuplicateKeyError):
        await C.idempotency().insert_one(
            {"_id": doc_id, "requestHash": rh, "status": status, "body": body, "createdAt": utcnow()}
        )
    return JSONResponse(body, status_code=status)
