"""Splash stats and the public reviews list for a club."""

from collections.abc import Iterator
from datetime import timedelta

import pytest
import time_machine
from bson import ObjectId
from httpx import AsyncClient

from app.core.time import utcnow
from app.db import collections as C
from tests.builders import make_booking, make_club
from tests.factories import auth, quick_user
from tests.integration.test_bookings import NOW, THU
from tests.integration.test_manager_settings import at

pytestmark = pytest.mark.db


@pytest.fixture
def frozen() -> Iterator[None]:
    with time_machine.travel(NOW, tick=False):
        yield


async def test_stats_counts_live_clubs_and_free_courts_tonight(api: AsyncClient, frozen: None) -> None:
    club = await make_club(courts=2)
    await make_club(courts=3, status="pending")
    await make_booking(club, club["courts"][0], at("20:30"), business_date=THU)
    r = await api.get("/api/v1/clubs/stats")
    assert r.status_code == 200, r.text
    # slots from 18:00: 19:00, 20:30, 22:00, 23:30 on 2 courts = 8, minus one booking
    assert r.json() == {"clubsLive": 1, "courtsFreeTonight": 7}


async def test_reviews_list_newest_first_with_short_names(api: AsyncClient, frozen: None) -> None:
    club = await make_club(courts=1, rating=(9, 2))
    me = await quick_user(name="Noor Hasan")
    other = await quick_user(name="Sayed Mahmood")
    b = await make_booking(club, club["courts"][0], at("16:00") - timedelta(days=3), business_date="2026-11-09")
    for i, (u, stars) in enumerate([(other["oid"], 4), (me["oid"], 5)]):
        await C.reviews().insert_one(
            {
                "_id": ObjectId(),
                "clubId": club["_id"],
                "bookingId": b["_id"],
                "userId": u,
                "rating": stars,
                "comment": f"Review {i}",
                "reports": [],
                "reportCount": 0,
                "status": "visible",
                "createdAt": utcnow() - timedelta(hours=2 - i),
                "updatedAt": None,
            }
        )
    await C.reviews().insert_one(
        {
            "clubId": club["_id"],
            "bookingId": b["_id"],
            "userId": ObjectId(),
            "rating": 1,
            "comment": "removed",
            "reports": [],
            "reportCount": 3,
            "status": "removed",
            "createdAt": utcnow(),
        }
    )
    r = await api.get(f"/api/v1/clubs/{club['slug']}/reviews", headers=auth(me["token"]))
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["avg"] == 4.5
    assert body["count"] == 2
    assert [i["authorName"] for i in body["items"]] == ["Noor H.", "Sayed M."]
    assert [i["mine"] for i in body["items"]] == [True, False]
    assert body["nextCursor"] is None
    assert (await api.get("/api/v1/clubs/nope/reviews")).status_code == 404
