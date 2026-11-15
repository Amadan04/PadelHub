"""FastAPI application factory."""

import asyncio
import contextlib
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import APIRouter, Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import admin, auth, bookings, clubs, health, invitations, manager, me, notifications, payments, reviews
from app.core.config import get_settings
from app.core.errors import install_error_handlers
from app.core.head import HeadAsGetMiddleware
from app.core.headers import SecurityHeadersMiddleware
from app.core.input_guard import InputGuardMiddleware
from app.core.logging import RequestContextMiddleware, configure_logging
from app.core.ratelimit import default_rate_limit, install_rate_limits
from app.core.spa import install_spa
from app.db.client import close_client
from app.services import jobs

API_PREFIX = "/api/v1"

# Every v1 router; tests/unit/test_rbac_policy.py checks each route in them has an access policy.
ROUTERS = [
    health.router,
    auth.router,
    me.router,
    clubs.router,
    payments.router,
    notifications.router,
    bookings.router,
    invitations.router,
    manager.router,
    reviews.router,
    admin.router,
]


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    task = asyncio.create_task(jobs.loop()) if get_settings().jobs_enabled else None
    yield
    if task:
        task.cancel()
        with contextlib.suppress(asyncio.CancelledError):
            await task
    await close_client()


def create_app() -> FastAPI:
    settings = get_settings()
    configure_logging(settings.log_level)
    app = FastAPI(
        title="PadelHub API",
        version="0.1.0",
        docs_url="/api/docs",
        redoc_url=None,
        openapi_url="/api/openapi.json",
        lifespan=lifespan,
    )
    install_error_handlers(app)
    install_rate_limits(app)
    app.add_middleware(HeadAsGetMiddleware)  # innermost: logs and headers still see HEAD
    app.add_middleware(InputGuardMiddleware)
    app.add_middleware(SecurityHeadersMiddleware, hsts=settings.is_production)
    app.add_middleware(RequestContextMiddleware)
    if not settings.is_production:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=settings.cors_origins,
            allow_credentials=True,
            allow_methods=["*"],
            allow_headers=["*"],
        )

    v1 = APIRouter(prefix=API_PREFIX, dependencies=[Depends(default_rate_limit)])
    for router in ROUTERS:
        v1.include_router(router)
    app.include_router(v1)
    if settings.static_dir:
        install_spa(app, settings.static_dir)  # last: its catch-all route must not shadow the API
    return app


app = create_app()
