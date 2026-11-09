"""MongoDB connection (PyMongo async). One client per process."""

from pymongo import AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase

from app.core.config import get_settings

_client: AsyncMongoClient[dict[str, object]] | None = None


def get_client() -> AsyncMongoClient[dict[str, object]]:
    global _client
    if _client is None:
        s = get_settings()
        _client = AsyncMongoClient(s.mongodb_uri, tz_aware=True, retryWrites=True, appname="padelhub-api")
    return _client


def get_db() -> AsyncDatabase[dict[str, object]]:
    return get_client()[get_settings().mongodb_db]


async def close_client() -> None:
    global _client
    if _client is not None:
        await _client.close()
        _client = None


async def ping() -> bool:
    try:
        await get_client().admin.command("ping")
    except Exception:
        return False
    return True
