"""Play tab modules (P-29): the "at a glance" heatmap and "Your usual"."""

from datetime import timedelta
from typing import Any

import pytest
from bson import ObjectId
from httpx import AsyncClient

from app.core.time import at_minutes, local_today
from app.db import collections as C
from app.services.play import glance_columns
from tests.builders import make_booking, make_club
from tests.factories import auth, quick_user

pytestmark = pytest.mark.db

H = 60


def test_columns_include_the_wanted_time_and_end_by_2330() -> None:
    fmt = [f"{m // 60:02d}:{m % 60:02d}" for m in glance_columns(19 * H)]
    assert fmt == ["16:00", "17:30", "19:00", "20:30", "22:00", "23:30"]
    assert [m // 60 for m in glance_columns(10 * H)] == [10, 11, 13, 14, 16, 17]
    assert glance_columns(23 * H + 30)[-1] == 23 * H + 30
    assert 19 * H + 30 in glance_columns(19 * H + 30)


async def test_glance_counts_free_courts_per_club(api: AsyncClient) -> None:
    club = await make_club(name="Glance Padel Club", courts=4)
    day = local_today() + timedelta(days=1)
    await make_booking(club, club["courts"][0], at_minutes(day, 19 * H), business_date=day.isoformat())
    r = await api.get("/api/v1/clubs/glance", params={"date": day.isoformat(), "time": "19:00"})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["columns"] == ["16:00", "17:30", "19:00", "20:30", "22:00", "23:30"]
    assert body["selected"] == "19:00"
    row = next(x for x in body["rows"] if x["slug"] == club["slug"])
    assert [c["free"] for c in row["cells"]] == [4, 4, 3, 4, 4, 4]
    assert row["cells"][2]["start"].endswith("T16:00:00Z")  # 19:00 Bahrain


async def test_glance_skips_pending_clubs(api: AsyncClient) -> None:
    club = await make_club(name="Pending Glance Club", status="pending")
    r = await api.get("/api/v1/clubs/glance", params={"time": "20:30"})
    assert club["slug"] not in [x["slug"] for x in r.json()["rows"]]


async def _game(club: dict[str, Any], weeks_ago: int, me: ObjectId, crew: list[dict[str, Any]]) -> None:
    day = local_today() - timedelta(days=7 * weeks_ago)
    b = await make_booking(
        club,
        club["courts"][1],
        at_minutes(day, 19 * H),
        business_date=day.isoformat(),
        booker_id=me,
        status="completed",
    )
    others = [
        {**b["players"][0], "userId": p["oid"], "name": p["doc"]["name"], "role": "invitee", "shareFils": 0}
        for p in crew
    ]
    await C.bookings().update_one({"_id": b["_id"]}, {"$push": {"players": {"$each": others}}})


async def test_usual_needs_three_games_with_the_same_crew(api: AsyncClient) -> None:
    me = await quick_user(name="Usual Player")
    ali, maryam = await quick_user(name="Ali Hasan"), await quick_user(name="Maryam Noor")
    club = await make_club(name="Usual Smash Arena", courts=4)

    await _game(club, 1, me["oid"], [ali, maryam])
    await _game(club, 2, me["oid"], [ali, maryam])
    r = await api.get("/api/v1/me/usual", headers=auth(me["token"]))
    assert r.status_code == 200
    assert r.json() is None  # two games are not a habit yet

    await _game(club, 3, me["oid"], [ali])  # a different crew doesn't count towards it
    assert (await api.get("/api/v1/me/usual", headers=auth(me["token"]))).json() is None

    await _game(club, 4, me["oid"], [ali, maryam])
    body = (await api.get("/api/v1/me/usual", headers=auth(me["token"]))).json()
    assert body["club"]["slug"] == club["slug"]
    assert body["time"] == "19:00"
    assert body["games"] == 3
    assert sorted(p["name"] for p in body["crew"]) == ["Ali Hasan", "Maryam Noor"]
    nxt = body["next"]
    assert nxt["slotStart"].endswith("T16:00:00Z")
    assert nxt["courtNumber"] == club["courts"][1]["number"]  # the usual court, free
    assert nxt["date"] >= local_today().isoformat()


async def test_usual_is_for_players_only(api: AsyncClient) -> None:
    admin = await quick_user(role="admin")
    assert (await api.get("/api/v1/me/usual", headers=auth(admin["token"]))).status_code == 403
    assert (await api.get("/api/v1/me/usual")).status_code == 401
