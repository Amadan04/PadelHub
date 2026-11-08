"""Rate limits (slowapi, per client IP). Values from spec/05-api.md#conventions."""

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded

from app.core.config import get_settings
from app.core.errors import error_body


def _ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for")
    if fwd:
        return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


AUTH_LIMIT = "5/minute;20/hour"
CARD_LIMIT = "10/minute"
BOOKING_LIMIT = "10/minute"
DEFAULT_LIMIT = "120/minute"

limiter = Limiter(key_func=_ip, default_limits=[DEFAULT_LIMIT], enabled=get_settings().rate_limit_enabled)


def install_rate_limits(app: FastAPI) -> None:
    app.state.limiter = limiter

    @app.exception_handler(RateLimitExceeded)
    async def _limited(_: Request, exc: RateLimitExceeded) -> JSONResponse:
        return JSONResponse(
            error_body("RATE_LIMITED", "Too many requests. Wait a moment and try again."), status_code=429
        )
