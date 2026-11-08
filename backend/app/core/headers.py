"""Security headers on every API response (spec/09-security.md "Transport and headers").

Same set as the SPA on Vercel, a locked-down CSP for JSON (the interactive docs keep their own), HSTS in
production, and `Cache-Control: no-store` on anything sent with credentials or setting a cookie.
"""

from starlette.datastructures import MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

BASE = {
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
    "permissions-policy": "camera=(), microphone=(), geolocation=()",
    "x-frame-options": "DENY",
    "cross-origin-opener-policy": "same-origin",
}
API_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
DOCS_PREFIXES = ("/api/docs", "/api/openapi.json")


class SecurityHeadersMiddleware:
    def __init__(self, app: ASGIApp, *, hsts: bool) -> None:
        self.app = app
        self.hsts = hsts

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        path: str = scope.get("path", "")
        req_headers = {k.lower(): v for k, v in scope.get("headers", [])}
        credentialed = b"authorization" in req_headers or b"cookie" in req_headers

        async def send_with_headers(message: Message) -> None:
            if message["type"] == "http.response.start":
                h = MutableHeaders(scope=message)
                for k, v in BASE.items():
                    h.setdefault(k, v)
                if not path.startswith(DOCS_PREFIXES):
                    h.setdefault("content-security-policy", API_CSP)
                if self.hsts:
                    h.setdefault("strict-transport-security", "max-age=31536000; includeSubDomains")
                if (credentialed or "set-cookie" in h) and "cache-control" not in h:
                    h["cache-control"] = "no-store"
            await send(message)

        await self.app(scope, receive, send_with_headers)
