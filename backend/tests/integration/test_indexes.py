"""The index set is pinned (index audit, decision P-33): every index has a query that uses it or enforces a rule
(uniqueness, TTL, the double-booking guard). Adding or removing one must update this test and spec/04."""

from typing import Any

import pytest
from pymongo import ASCENDING, DESCENDING, TEXT, IndexModel

from app.db.schema import INDEXES, RETIRED_INDEXES, apply_schema

pytestmark = pytest.mark.db

EXPECTED: dict[str, set[str]] = {
    "bookings": {"uniq_confirmed_slot", "booker_newest", "player_newest", "club_day", "uniq_code", "status_end"},
    "users": {"uniq_email", "uniq_username", "uniq_phone"},
    "sessions": {"uniq_refresh", "session_user", "session_family", "ttl_expires"},
    "tokens": {"uniq_token", "ttl_expires"},
    "clubs": {"status_gov", "uniq_slug"},
    "courts": {"club_active"},
    "payments": {"booking_ledger"},
    "waitlist_entries": {"uniq_waitlist", "club_slot", "user_slot"},
    "notifications": {"user_newest", "user_unread", "ttl_180d"},
    "reviews": {"uniq_booking_user", "club_reviews", "reported_queue"},
    "audit_logs": {"ttl_1y", "actor_time", "target", "action_time"},
    "booking_day_counters": {"ttl_expires"},
    "idempotency_keys": {"ttl_24h"},
}


async def _names(db: Any, collection: str) -> set[str]:
    return {ix["name"] async for ix in await db[collection].list_indexes()} - {"_id_"}


def test_index_definitions_are_pinned() -> None:
    assert {c: {m.document["name"] for m in models} for c, models in INDEXES.items()} == EXPECTED
    for collection, names in RETIRED_INDEXES.items():
        assert not set(names) & EXPECTED.get(collection, set()), "a retired index is still defined"


async def test_database_has_exactly_the_pinned_indexes(db: Any) -> None:
    await apply_schema(db)
    for collection, names in EXPECTED.items():
        assert await _names(db, collection) == names, collection


async def test_setup_drops_retired_indexes_idempotently(db: Any) -> None:
    # an older deployment still has the four unused indexes
    await db["users"].create_indexes(
        [IndexModel([("name", TEXT), ("email", TEXT), ("username", TEXT)], name="user_text")]
    )
    await db["clubs"].create_indexes(
        [
            IndexModel([("location", "2dsphere")], name="geo_location", sparse=True),
            IndexModel([("name", TEXT), ("area", TEXT), ("address", TEXT)], name="club_text"),
        ]
    )
    await db["payments"].create_indexes(
        [IndexModel([("clubId", ASCENDING), ("createdAt", DESCENDING)], name="club_ledger")]
    )
    assert "club_text" in await _names(db, "clubs")

    await apply_schema(db)
    await apply_schema(db)  # a second run (every deploy) finds nothing to drop and changes nothing

    for collection, retired in RETIRED_INDEXES.items():
        assert not (await _names(db, collection)) & set(retired), collection
        assert await _names(db, collection) == EXPECTED[collection]
