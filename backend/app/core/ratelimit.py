"""Rate limits (slowapi, per client IP). Values from spec/05-api.md#conventions."""

import contextlib
import math
import time
from collections.abc import Callable
from typing import Any

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded

from app.core.config import get_settings
from app.core.errors import error_body
from app.core.net import client_ip

AUTH_LIMIT = "5/minute;20/hour"
CARD_LIMIT = "10/minute"
BOOKING_LIMIT = "10/minute"
DEFAULT_LIMIT = "120/minute"

limiter = Limiter(key_func=client_ip, default_limits=[DEFAULT_LIMIT], enabled=get_settings().rate_limit_enabled)


def exempt[F: Callable[..., Any]](fn: F) -> F:
    """Typed `@limiter.exempt`: no default limit for this route (slowapi matches it by module and name)."""
    limiter.exempt(fn)  # type: ignore[no-untyped-call]  # registers the name; its wrapper isn't needed
    return fn


def retry_after_seconds(request: Request, exc: RateLimitExceeded) -> int:
    """Seconds until the limit that was hit has room again (the Retry-After header), at least 1."""
    hit = getattr(request.state, "view_rate_limit", None)
    if hit:
        with contextlib.suppress(Exception):  # storage hiccup: fall back to the window length
            reset_at, _remaining = limiter.limiter.get_window_stats(hit[0], *hit[1])
            return max(1, math.ceil(reset_at - time.time()))
    return max(1, int(exc.limit.limit.get_expiry())) if exc.limit else 60


async def default_rate_limit(request: Request) -> None:
    """DEFAULT_LIMIT for every API route without its own `@limiter.limit` (a dependency of the /api/v1 router).

    slowapi's middleware can't do this here: FastAPI keeps included routers as `_IncludedRouter` objects, so the
    middleware never finds the endpoint and lets every request through; only the decorated routes were limited.
    Runs after routing, before the route's auth dependencies and body validation. Health checks are exempt.
    """
    endpoint = request.scope.get("endpoint")
    if endpoint is None or f"{endpoint.__module__}.{endpoint.__name__}" in limiter._route_limits:
        return  # decorated routes count against their own limit (checked when the endpoint runs)
    limiter._check_request_limit(request, endpoint, True)  # raises RateLimitExceeded -> 429 below


def install_rate_limits(app: FastAPI) -> None:
    app.state.limiter = limiter

    @app.exception_handler(RateLimitExceeded)
    async def _limited(request: Request, exc: RateLimitExceeded) -> JSONResponse:
        return JSONResponse(
            error_body("RATE_LIMITED", "Too many requests. Wait a moment and try again."),
            status_code=429,
            headers={"Retry-After": str(retry_after_seconds(request, exc))},
        )
