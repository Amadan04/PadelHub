"""Client IP for rate limits, audit and sessions.

`X-Forwarded-For` is client-controlled on its left side: anyone can send `X-Forwarded-For: 1.2.3.4`. Only the
entries appended by our own proxies can be trusted, so the client IP is the entry `TRUSTED_PROXY_HOPS` places
from the right (production: Vercel rewrite -> Render -> app = 2). With 0 hops (local, tests) the header is
ignored and the socket peer is used.
"""

from fastapi import Request

from app.core.config import get_settings


def client_ip(request: Request) -> str:
    hops = get_settings().trusted_proxy_hops
    if hops > 0:
        parts = [p.strip() for p in request.headers.get("x-forwarded-for", "").split(",") if p.strip()]
        if len(parts) >= hops:
            return parts[-hops][:64]
    return (request.client.host if request.client else "unknown")[:64]
