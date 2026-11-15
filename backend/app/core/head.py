"""HEAD on API routes behaves like GET without a body (RFC 9110 §9.3.2), e.g. `curl -I /api/v1/health`.

FastAPI only registers GET for `@router.get`, so HEAD used to fall through to a 404. This ASGI middleware runs the
request as GET (same auth, RBAC and rate limits) and drops the body, keeping the status and headers."""

from starlette.types import ASGIApp, Message, Receive, Scope, Send

API_PREFIX = "/api/"


class HeadAsGetMiddleware:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http" or scope["method"] != "HEAD" or not scope["path"].startswith(API_PREFIX):
            await self.app(scope, receive, send)
            return

        async def send_without_body(message: Message) -> None:
            if message["type"] == "http.response.body":
                message = {"type": "http.response.body", "body": b"", "more_body": message.get("more_body", False)}
            await send(message)

        await self.app({**scope, "method": "GET"}, receive, send_without_body)
