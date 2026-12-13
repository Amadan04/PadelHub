"""Seed v2 (D13): loads cleanly through the validators and keeps every cross-document invariant."""

import sys
from collections import defaultdict
from datetime import timedelta
from pathlib import Path

import pytest
from httpx import AsyncClient

from app.core.money import fils_from_decimal
from app.core.time import local_today
from app.db import collections as C
from app.db.client import get_db
from app.seed import DEMO_PASSWORD, Seeder, seed
from app.seed_bahrain import BahrainSeeder

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "padelhub_db"))
from check_integrity import check as check_integrity

pytestmark = pytest.mark.db


async def test_seed_loads_and_keeps_invariants(api: AsyncClient) -> None:
    counts = await seed(reset=True, password=DEMO_PASSWORD)
    assert counts["clubs"] == 7
    assert 100 <= counts["bookings"] <= 220
    assert await C.clubs().count_documents({"status": "pending"}) == 2

    ledger: dict[tuple[object, int], int] = defaultdict(int)
    async for p in C.payments().find():
        sign = -1 if p["type"] in ("refund", "cash_reversal") else 1
        for a in p["allocations"]:
            ledger[(p["bookingId"], a["playerIndex"])] += sign * a["amount"]
    slots = set()
    async for b in C.bookings().find():
        price = fils_from_decimal(b["price"])
        assert sum(p["shareFils"] for p in b["players"]) == price, b["code"]
        for i, p in enumerate(b["players"]):
            assert p["paidFils"] == ledger[(b["_id"], i)], (b["code"], i)
        if b["status"] == "confirmed":
            key = (b["courtId"], b["slotStart"])
            assert key not in slots
            slots.add(key)
    async for club in C.clubs().find({"status": "approved"}):
        ratings = [r["rating"] async for r in C.reviews().find({"clubId": club["_id"], "status": "visible"})]
        assert club["ratingSum"] == sum(ratings)
        assert club["ratingCount"] == len(ratings) > 0

    demo = await C.bookings().find_one({"code": "PH-3XR8"})
    assert demo is not None
    assert len(demo["players"]) == 4
    assert demo["status"] == "confirmed"
    khalid = await C.users().find_one({"email": "khalid.a@gmail.com"})
    assert await C.bookings().count_documents({"bookerId": khalid["_id"], "status": "no_show"}) >= 3
    assert await C.reviews().count_documents({"reportCount": {"$gt": 0}}) == 1
    assert await C.waitlist().count_documents({}) == 4
    hussain = await C.users().find_one({"email": "hussain@padelhub.bh"})
    assert await C.reviews().count_documents({"userId": hussain["_id"]}) == 0

    r = await api.post("/api/v1/auth/login", json={"identifier": "hussain@padelhub.bh", "password": DEMO_PASSWORD})
    assert r.status_code == 200, r.text
    tok = r.json()["accessToken"]
    mine = await api.get("/api/v1/bookings", headers={"Authorization": f"Bearer {tok}"})
    assert "PH-3XR8" in [b["code"] for b in mine.json()["items"]]
    tomorrow = (local_today() + timedelta(days=1)).isoformat()
    seef = await api.get("/api/v1/clubs/seef-glass-courts/availability", params={"date": tomorrow})
    assert seef.status_code == 200

    problems = await check_integrity(get_db())
    assert problems == []

    with pytest.raises(RuntimeError):
        await seed(reset=False)


@pytest.mark.parametrize("cls", [Seeder, BahrainSeeder])
def test_seed_is_deterministic(cls: type[Seeder]) -> None:
    a, b = cls("x" * 8), cls("x" * 8)
    a.now = b.now
    a.build()
    b.build()
    assert [x["code"] for x in a.bookings] == [x["code"] for x in b.bookings]
    assert [x["_id"] for x in a.bookings] == [x["_id"] for x in b.bookings]


async def test_bahrain_seed_loads_and_keeps_invariants(api: AsyncClient) -> None:
    counts = await seed(reset=True, password=DEMO_PASSWORD, dataset="bahrain")
    assert counts["clubs"] == 14
    assert await C.clubs().count_documents({"status": "pending"}) == 2
    async for club in C.clubs().find({"status": "approved"}):
        assert club["photos"], club["slug"]
        assert all(p["url"].startswith("https://upload.wikimedia.org/") for p in club["photos"])
        assert club["location"]["type"] == "Point"
        assert club["contact"] == {"phone": None, "email": None}  # never a made-up number for a real club
        assert club["ratingCount"] > 0

    r = await api.post("/api/v1/auth/login", json={"identifier": "hasan@padelhub.bh", "password": DEMO_PASSWORD})
    assert r.status_code == 200, r.text
    mine = await api.get("/api/v1/bookings", headers={"Authorization": f"Bearer {r.json()['accessToken']}"})
    assert "Let's Padel" in [b["club"]["name"] for b in mine.json()["items"]]
    page = await api.get("/api/v1/clubs/lets-padel")
    assert page.status_code == 200
    assert page.json()["photos"][0]["alt"].startswith("Representative photo")

    assert await check_integrity(get_db()) == []
