"""Client IP for rate limits, audit and sessions.

`X-Forwarded-For` is client-controlled on its left side: anyone can send `X-Forwarded-For: 1.2.3.4`. Only the
entries appended by our own proxies can be trusted, so the client IP is the entry `TRUSTED_PROXY_HOPS` places
from the right (self-hosted production: Caddy -> app = 1). With 0 hops (local, tests) the header is
ignored and the socket peer is used.

Behind Cloudflare every request reaches Caddy from a Cloudflare edge address, so the rule above would put all
visitors who share an edge into one rate-limit bucket. `CLIENT_IP_HEADER=CF-Connecting-IP` uses the address
Cloudflare saw instead (P-28). It is only honoured when it holds a valid IP address.
"""

from ipaddress import ip_address

from fastapi import Request

from app.core.config import get_settings


def client_ip(request: Request) -> str:
    settings = get_settings()
    if settings.client_ip_header:
        value = request.headers.get(settings.client_ip_header, "").strip()
        try:
            return str(ip_address(value))[:64]
        except ValueError:
            pass
    hops = settings.trusted_proxy_hops
    if hops > 0:
        parts = [p.strip() for p in request.headers.get("x-forwarded-for", "").split(",") if p.strip()]
        if len(parts) >= hops:
            return parts[-hops][:64]
    return (request.client.host if request.client else "unknown")[:64]
