"""Test fixtures. Integration tests run against a real MongoDB replica set (docker compose or CI),
using a separate database so local data is never touched."""

import os

os.environ.setdefault("ENV", "test")
os.environ["MONGODB_DB"] = os.environ.get("TEST_MONGODB_DB", "padelhub_test")
os.environ.setdefault("MONGODB_URI", "mongodb://127.0.0.1:27017/?directConnection=true")
os.environ.setdefault("EMAIL_BACKEND", "memory")
os.environ.setdefault("JOBS_ENABLED", "false")
os.environ.setdefault("RATE_LIMIT_ENABLED", "false")

from collections.abc import AsyncIterator

import pytest
from httpx import ASGITransport, AsyncClient

from app.core.config import get_settings
from app.db.client import get_db, ping
from app.db.schema import COLLECTIONS, apply_schema

_schema_ready = False


@pytest.fixture
async def db() -> object:
    """Empty, schema-validated test database. Skips the test if MongoDB isn't running."""
    global _schema_ready
    if not await ping():
        pytest.skip("MongoDB replica set not reachable (start it with `docker compose up -d mongo`)")
    database = get_db()
    assert get_settings().mongodb_db.endswith("_test")
    if not _schema_ready:
        await apply_schema(database)
        _schema_ready = True
    for name in COLLECTIONS:
        await database[name].delete_many({})
    from app.services import email

    email.outbox.clear()
    return database


@pytest.fixture
async def api(db: object) -> AsyncIterator[AsyncClient]:
    from app.main import create_app

    app = create_app()
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        client.headers["X-Requested-With"] = "fetch"
        yield client
