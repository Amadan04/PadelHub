from collections.abc import Iterator
from datetime import UTC, date, datetime, timedelta

import pytest
import time_machine
from httpx import AsyncClient

from app.core.time import utcnow
from app.db import collections as C
from app.services.avail_rules import is_hot, match_slot, nearest_free
from tests.builders import add_waitlist, bands, make_booking, make_club, week
from tests.factories import auth, register

pytestmark = pytest.mark.db

THU = "2026-11-12"
NOW = datetime(2026, 11, 12, 7, 0, tzinfo=UTC)  # 10:00 Bahrain


def bh(hhmm: str, day: str = THU) -> datetime:
    """Bahrain wall time on a date -> UTC datetime."""
    h, m = map(int, hhmm.split(":"))
    d = date.fromisoformat(day)
    return datetime(d.year, d.month, d.day, tzinfo=UTC) + timedelta(hours=h - 3, minutes=m)


@pytest.fixture
def frozen() -> Iterator[None]:
    with time_machine.travel(NOW, tick=False):
        yield


# ---- pure rules -----------------------------------------------------------------------------------


def test_is_hot() -> None:
    assert is_hot(1, 4, 0)
    assert not is_hot(1, 1, 0)  # single-court club
    assert not is_hot(2, 4, 1)
    assert is_hot(3, 4, 2)  # 2+ waiting
    assert not is_hot(0, 4, 5)  # full is not hot


def test_match_slot_window_and_tie() -> None:
    starts = [16 * 60, 17 * 60 + 30, 19 * 60]
    assert match_slot(starts, 17 * 60 + 30) == 1
    assert match_slot(starts, 18 * 60 + 15) == 2  # 45 either side -> later wins
    assert match_slot(starts, 21 * 60) is None


def test_nearest_free_orders_by_distance() -> None:
    starts = [bh(t) for t in ("16:00", "17:30", "19:00", "20:30", "22:00")]
    free = [True, False, True, False, True]
    assert nearest_free(starts, free, bh("19:00")) == [4, 0]  # target excluded; 22:00 vs 16:00
    assert nearest_free(starts, free, bh("20:30"), limit=1) == [4]


# ---- matrix through the API ---------------------------------------------------------------------


@pytest.mark.usefixtures("frozen")
async def test_availability_matrix_statuses_and_prices(api: AsyncClient) -> None:
    club = await make_club(courts=3)
    c1, c2, c3 = club["courts"]
    me = await register(api)
    await make_booking(club, c1, bh("20:30"), business_date=THU)
    await make_booking(
        club, c2, bh("20:30"), business_date=THU, booker_id=__import__("bson").ObjectId(me["id"])
    )
    await C.courts().update_one(
        {"_id": c3["_id"]},
        {
            "$push": {
                "blocks": {
                    "_id": __import__("bson").ObjectId(),
                    "from": bh("22:00"),
                    "to": bh("23:30"),
                    "reason": "Resurfacing",
                    "createdBy": None,
                }
            }
        },
    )
    r = await api.get(f"/api/v1/clubs/{club['slug']}/availability?date={THU}", headers=auth(me["token"]))
    assert r.status_code == 200, r.text
    body = r.json()
    assert [s["label"] for s in body["slots"]] == ["16:00", "17:30", "19:00", "20:30", "22:00", "23:30"]
    assert body["peakLabel"] == "Peak from 20:30 · BHD 14.000"
    s2030 = body["slots"][3]
    assert s2030["freeCourts"] == 1
    assert s2030["hot"] is True
    assert s2030["price"] == "14.000"
    assert [row[3]["status"] for row in body["cells"]] == ["booked", "mine", "free"]
    assert body["cells"][2][4]["status"] == "blocked"
    assert body["cells"][0][0] == {"status": "free", "price": "12.000"}


async def test_past_slots_and_closed_day(api: AsyncClient) -> None:
    club = await make_club(courts=2)
    with time_machine.travel(bh("20:00"), tick=False):
        r = await api.get(f"/api/v1/clubs/{club['slug']}/availability?date={THU}")
    statuses = [s["status"] for s in r.json()["slots"]]
    assert statuses == ["past", "past", "past", "open", "open", "open"]
    await C.clubs().update_one(
        {"_id": club["_id"]},
        {
            "$set": {
                "specialSchedules": [
                    {
                        "_id": __import__("bson").ObjectId(),
                        "label": "Eid",
                        "fromDate": THU,
                        "toDate": THU,
                        "closed": True,
                    }
                ]
            }
        },
    )
    closed = (await api.get(f"/api/v1/clubs/{club['slug']}/availability?date={THU}")).json()
    assert closed["closed"] is True
    assert closed["specialLabel"] == "Eid"
    assert closed["slots"] == []


async def test_pending_club_is_not_public(api: AsyncClient) -> None:
    club = await make_club(status="pending")
    assert (await api.get(f"/api/v1/clubs/{club['slug']}")).status_code == 404
    assert (await api.get(f"/api/v1/clubs/{club['slug']}/availability")).status_code == 404


@pytest.mark.usefixtures("frozen")
async def test_club_detail(api: AsyncClient) -> None:
    club = await make_club(name="Saar Padel Club", courts=4, rating=(48, 10))
    r = await api.get(f"/api/v1/clubs/{club['slug']}?date={THU}")
    body = r.json()
    assert body["name"] == "Saar Padel Club"
    assert body["hoursLabel"] == "Open 7:00 – 01:00"
    assert body["rating"] == 4.8
    assert body["type"] == "Indoor"
    assert body["fromPrice"] == "12.000"
    assert [c["number"] for c in body["courts"]] == [1, 2, 3, 4]


# ---- search ---------------------------------------------------------------------------------------


@pytest.mark.usefixtures("frozen")
async def test_search_filters_matching_and_nearest(api: AsyncClient) -> None:
    saar = await make_club(name="Saar Padel Club", courts=2, governorate="Northern", rating=(48, 10))
    riffa = await make_club(
        name="Riffa Rally House", courts=3, governorate="Southern", area="Riffa", rating=(45, 10)
    )
    await make_club(
        name="Amwaj Beach Padel",
        courts=2,
        court_type="outdoor",
        governorate="Muharraq",
        area="Amwaj Islands",
        schedule=week("15:00", "01:00", "15:00"),
        rating=(47, 10),
    )
    for court in saar["courts"]:
        await make_booking(saar, court, bh("22:00"), business_date=THU)

    r = await api.get(f"/api/v1/clubs?date={THU}&time=22:00")
    body = r.json()
    assert body["summary"]["clubs"] == 3
    names = [c["name"] for c in body["items"]]
    assert names[-1] == "Saar Padel Club"  # full clubs last
    saar_card = body["items"][-1]
    assert saar_card["matchedSlot"]["freeCourts"] == 0
    assert saar_card["nearest"]["sameClub"] == bh("23:30").strftime("%Y-%m-%dT%H:%M:%SZ")
    assert saar_card["nearest"]["otherClub"]["name"] in {"Amwaj Beach Padel", "Riffa Rally House"}
    amwaj = next(c for c in body["items"] if c["name"] == "Amwaj Beach Padel")
    # Amwaj grid starts 15:00 -> 21:00 and 22:30; 22:00 matches 22:30 (later wins a tie)
    assert amwaj["matchedSlot"]["start"] == bh("22:30").strftime("%Y-%m-%dT%H:%M:%SZ")

    south = (await api.get(f"/api/v1/clubs?date={THU}&time=22:00&gov=Southern")).json()
    assert [c["name"] for c in south["items"]] == ["Riffa Rally House"]
    outdoor = (await api.get(f"/api/v1/clubs?date={THU}&time=22:00&type=outdoor")).json()
    assert [c["name"] for c in outdoor["items"]] == ["Amwaj Beach Padel"]
    q = (await api.get(f"/api/v1/clubs?date={THU}&time=22:00&q=riff")).json()
    assert [c["slug"] for c in q["items"]] == [riffa["slug"]]
    bad = await api.get(f"/api/v1/clubs?date={THU}&gov=Atlantis")
    assert bad.status_code == 422


@pytest.mark.usefixtures("frozen")
async def test_search_excludes_clubs_without_a_matching_slot(api: AsyncClient) -> None:
    await make_club(name="Early Club", schedule=week("06:00", "12:00", "06:00"))
    r = await api.get(f"/api/v1/clubs?date={THU}&time=20:30")
    assert r.json()["items"] == []


@pytest.mark.usefixtures("frozen")
async def test_waitlist_makes_slot_hot(api: AsyncClient) -> None:
    club = await make_club(courts=4)
    await add_waitlist(club, bh("19:00"), THU, 2)
    body = (await api.get(f"/api/v1/clubs/{club['slug']}/availability?date={THU}")).json()
    assert body["slots"][2]["hot"] is True
    assert body["slots"][2]["waiting"] == 2


@pytest.mark.usefixtures("frozen")
async def test_alternatives(api: AsyncClient) -> None:
    saar = await make_club(name="Saar", courts=1, rating=(40, 10))
    other = await make_club(name="Seef", courts=1, rating=(45, 10), price_bands=bands(11000, None))
    await make_booking(saar, saar["courts"][0], bh("22:00"), business_date=THU)
    r = await api.get(
        "/api/v1/availability/alternatives",
        params={"clubId": str(saar["_id"]), "slotStart": bh("22:00").isoformat()},
    )
    body = r.json()
    assert [a["start"] for a in body["sameClub"]][:2] == [
        bh("23:30").strftime("%Y-%m-%dT%H:%M:%SZ"),
        bh("20:30").strftime("%Y-%m-%dT%H:%M:%SZ"),
    ]
    assert body["otherClubs"][0]["name"] == "Seef"
    assert body["otherClubs"][0]["price"] == "11.000"
    assert other


async def test_horizon_closes_far_dates(api: AsyncClient) -> None:
    club = await make_club(courts=1)
    far = (utcnow() + timedelta(days=20)).date().isoformat()
    body = (await api.get(f"/api/v1/clubs/{club['slug']}/availability?date={far}")).json()
    assert {c["status"] for c in body["cells"][0]} == {"closed"}
