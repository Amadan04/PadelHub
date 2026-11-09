"""DELETE /me (NFR11, BR-112): blocked by upcoming bookings as booker, otherwise anonymised."""

from datetime import timedelta

import pytest
from httpx import AsyncClient

from app.core.time import utcnow
from app.db import collections as C
from app.db.collections import oid
from tests.builders import add_waitlist, make_booking, make_club
from tests.factories import auth, player_payload, quick_user, register

pytestmark = pytest.mark.db


async def delete(api: AsyncClient, token: str, password: str) -> object:
    return await api.request("DELETE", "/api/v1/me", json={"password": password}, headers=auth(token))


async def test_upcoming_bookings_as_booker_block_deletion(api: AsyncClient) -> None:
    payload = player_payload()
    me = await register(api, payload)
    club = await make_club(courts=1)
    await make_booking(
        club, club["courts"][0], utcnow() + timedelta(days=2), business_date="2026-11-14", booker_id=oid(me["id"])
    )
    r = await delete(api, me["token"], payload["password"])
    assert r.status_code == 409  # type: ignore[attr-defined]
    assert r.json()["error"] == {  # type: ignore[attr-defined]
        "code": "HAS_UPCOMING_BOOKINGS",
        "message": "Cancel your 1 upcoming booking first.",
        "details": {"count": 1},
    }


async def test_password_and_role_checks(api: AsyncClient) -> None:
    payload = player_payload()
    me = await register(api, payload)
    r = await delete(api, me["token"], "not-my-password")
    assert r.status_code == 400  # type: ignore[attr-defined]
    manager = await quick_user(role="club_manager")
    assert (await delete(api, manager["token"], "court-time-90")).status_code == 403  # type: ignore[attr-defined]


async def test_delete_anonymises_and_keeps_history(api: AsyncClient) -> None:
    payload = player_payload()
    me = await register(api, payload)
    uid = oid(me["id"])
    club = await make_club(courts=2)
    past = await make_booking(
        club,
        club["courts"][0],
        utcnow() - timedelta(days=3),
        business_date="2026-11-05",
        booker_id=uid,
        status="completed",
    )
    await C.reviews().insert_one(
        {
            "clubId": club["_id"],
            "bookingId": past["_id"],
            "userId": uid,
            "rating": 5,
            "comment": "Great",
            "reports": [],
            "reportCount": 0,
            "status": "visible",
            "removedBy": None,
            "createdAt": utcnow(),
            "updatedAt": None,
        }
    )
    # someone else's upcoming game where I'm a pending invitee
    host = await quick_user()
    future = await make_booking(
        club, club["courts"][1], utcnow() + timedelta(days=1), business_date="2026-11-13", booker_id=host["oid"]
    )
    await C.bookings().update_one(
        {"_id": future["_id"]},
        {
            "$push": {
                "players": {
                    "userId": uid,
                    "email": None,
                    "name": "Me Myself",
                    "role": "invitee",
                    "inviteStatus": "pending",
                    "shareFils": 6000,
                    "paidFils": 0,
                    "coveredByBooker": False,
                    "invitationId": None,
                }
            },
        },
    )
    await C.bookings().update_one({"_id": future["_id"]}, {"$set": {"players.0.shareFils": 6000}})
    await add_waitlist(club, utcnow() + timedelta(days=1), "2026-11-13", 1)
    await C.waitlist().update_one({"clubId": club["_id"]}, {"$set": {"userId": uid}})

    r = await delete(api, me["token"], payload["password"])
    assert r.status_code == 204, r.text  # type: ignore[attr-defined]

    u = await C.users().find_one({"_id": uid})
    assert u is not None
    assert (u["status"], u["name"], u["passwordHash"]) == ("deleted", "Deleted user", "!")
    assert payload["email"] not in u["email"]
    assert u["phone"].startswith("deleted:")
    assert await C.sessions().count_documents({"userId": uid}) == 0
    assert await C.waitlist().count_documents({"userId": uid}) == 0
    assert await C.notifications().count_documents({"userId": uid}) == 0

    f = await C.bookings().find_one({"_id": future["_id"]})
    assert f is not None
    assert f["players"][1]["inviteStatus"] == "declined"
    assert [p["shareFils"] for p in f["players"]] == [12000, 0]  # the host absorbs the unpaid share
    p = await C.bookings().find_one({"_id": past["_id"]})
    assert p is not None
    assert p["players"][0]["name"] == "Deleted user"

    reviews = await api.get(f"/api/v1/clubs/{club['slug']}/reviews")
    assert reviews.json()["items"][0]["authorName"] == "Former player"

    assert (await api.get("/api/v1/me", headers=auth(me["token"]))).status_code == 401
    login = await api.post("/api/v1/auth/login", json={"identifier": payload["email"], "password": payload["password"]})
    assert login.status_code == 401
    assert await C.audit_logs().count_documents({"action": "user.deleted", "documentId": uid}) == 1
