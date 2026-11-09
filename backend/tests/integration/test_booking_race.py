"""NFR03 / C1: the double-booking guard under concurrency (unique partial index + transaction T1)."""

import asyncio

import pytest
from httpx import AsyncClient

from app.db import collections as C
from tests.builders import make_club
from tests.factories import quick_user
from tests.integration.test_bookings import bh, book, card, frozen  # noqa: F401

pytestmark = pytest.mark.db


@pytest.mark.usefixtures("frozen")
async def test_fifty_simultaneous_requests_exactly_one_succeeds(api: AsyncClient) -> None:
    """NFR03: 50 players race for one slot -> exactly 1 x 201, 49 x 409, one booking, one charge."""
    club = await make_club(courts=1)
    users = [await quick_user() for _ in range(50)]
    tokens = [await card(api, u["token"]) for u in users]
    body = {"courtId": str(club["courts"][0]["_id"]), "slotStart": bh("20:30"), "payMode": "full_card"}
    results = await asyncio.gather(
        *(book(api, u["token"], dict(body, cardToken=t)) for u, t in zip(users, tokens, strict=True))
    )
    codes = sorted(r.status_code for r in results)
    assert codes.count(201) == 1, codes
    assert codes.count(409) == 49, codes
    assert await C.bookings().count_documents({"status": "confirmed"}) == 1
    assert await C.payments().count_documents({"type": "charge"}) == 1
