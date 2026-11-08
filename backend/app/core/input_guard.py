"""Reject JSON bodies with keys that start with `$` or contain `.` (spec/09-security.md).

Runs before routing, so operator-injection payloads like {"email": {"$ne": null}} never reach a handler,
even before Pydantic's strict typing would reject them. Also enforces a body size cap.
"""

import json
from typing import Any

from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.core.errors import error_body

MAX_BODY_BYTES = 256 * 1024
MAX_DEPTH = 32


def find_bad_key(value: Any, path: str = "", depth: int = 0) -> str | None:
    """Return the dotted path of the first forbidden key, or None if the document is clean."""
    if depth > MAX_DEPTH:
        return path or "<root>"
    if isinstance(value, dict):
        for key, child in value.items():
            k = str(key)
            here = f"{path}/{k}" if path else k
            if k.startswith("$") or "." in k:
                return here
            bad = find_bad_key(child, here, depth + 1)
            if bad:
                return bad
    elif isinstance(value, list):
        for i, child in enumerate(value):
            bad = find_bad_key(child, f"{path}[{i}]", depth + 1)
            if bad:
                return bad
    return None


class InputGuardMiddleware:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http" or scope["method"] not in ("POST", "PUT", "PATCH", "DELETE"):
            await self.app(scope, receive, send)
            return
        headers = {k.decode().lower(): v.decode() for k, v in scope.get("headers", [])}
        if "application/json" not in headers.get("content-type", ""):
            await self.app(scope, receive, send)
            return

        chunks: list[bytes] = []
        size = 0
        more = True
        while more:
            message = await receive()
            if message["type"] == "http.disconnect":
                return
            body = message.get("body", b"")
            size += len(body)
            if size > MAX_BODY_BYTES:
                await _reject(send, 413, "PAYLOAD_TOO_LARGE", "Request body is too large.")
                return
            chunks.append(body)
            more = message.get("more_body", False)
        raw = b"".join(chunks)

        if raw.strip():
            try:
                doc = json.loads(raw)
            except ValueError:
                await _reject(send, 400, "BAD_REQUEST", "Body is not valid JSON.")
                return
            bad = find_bad_key(doc)
            if bad:
                await _reject(
                    send,
                    422,
                    "VALIDATION_ERROR",
                    "Some fields are invalid.",
                    {"fields": [{"field": bad, "message": "Keys may not start with $ or contain a dot."}]},
                )
                return

        sent = False

        async def replay() -> Message:
            nonlocal sent
            if not sent:
                sent = True
                return {"type": "http.request", "body": raw, "more_body": False}
            return await receive()

        await self.app(scope, replay, send)


async def _reject(
    send: Send, status: int, code: str, message: str, details: dict[str, Any] | None = None
) -> None:
    body = json.dumps(error_body(code, message, details)).encode()
    await send(
        {
            "type": "http.response.start",
            "status": status,
            "headers": [(b"content-type", b"application/json"), (b"content-length", str(len(body)).encode())],
        }
    )
    await send({"type": "http.response.body", "body": body})
