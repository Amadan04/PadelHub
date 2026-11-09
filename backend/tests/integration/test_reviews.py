"""UC8 reviews: eligibility, once per player, rating kept in step, edit/delete, reports (BR-80..BR-83)."""

from datetime import timedelta
from typing import Any

import pytest
from bson import ObjectId
from httpx import AsyncClient

from app.core.time import utcnow
from app.db import collections as C
from tests.builders import make_booking, make_club
from tests.factories import auth, quick_user

pytestmark = pytest.mark.db


async def completed_game(
    status: str = "completed", days_ago: float = 1, rating: tuple[int, int] = (9, 2)
) -> dict[str, Any]:
    """A club rated 4.5 (9 / 2) and a booking by a fresh player."""
    club = await make_club(courts=1, rating=rating)
    booker = await quick_user(name="Noor Hasan")
    b = await make_booking(
        club,
        club["courts"][0],
        utcnow() - timedelta(days=days_ago),
        business_date="2026-11-10",
        booker_id=booker["oid"],
        status=status,
    )
    return {"club": club, "booker": booker, "booking": b, "id": str(b["_id"])}


async def post(api: AsyncClient, g: dict[str, Any], body: dict[str, Any], user: dict[str, Any] | None = None) -> Any:
    return await api.post(f"/api/v1/bookings/{g['id']}/review", json=body, headers=auth((user or g["booker"])["token"]))


async def test_review_once_and_the_club_rating_moves_at_once(api: AsyncClient) -> None:
    g = await completed_game()
    s = await api.get(f"/api/v1/bookings/{g['id']}/review", headers=auth(g["booker"]["token"]))
    assert s.status_code == 200
    assert s.json()["eligible"] is True
    assert s.json()["club"]["rating"] == 4.5
    detail = await api.get(f"/api/v1/bookings/{g['id']}", headers=auth(g["booker"]["token"]))
    assert detail.json()["reviewable"] is True

    r = await post(api, g, {"rating": 5, "comment": "  Great glass, <b>fast</b> courts.  "})
    assert r.status_code == 201, r.text
    assert (r.json()["club"]["rating"], r.json()["club"]["count"]) == (4.67, 3)
    assert r.json()["review"]["comment"] == "Great glass, <b>fast</b> courts."  # trimmed, stored as plain text

    again = await post(api, g, {"rating": 4})
    assert again.status_code == 409
    assert again.json()["error"]["code"] == "ALREADY_REVIEWED"
    detail = await api.get(f"/api/v1/bookings/{g['id']}", headers=auth(g["booker"]["token"]))
    assert (detail.json()["reviewable"], detail.json()["reviewed"], detail.json()["myRating"]) == (False, True, 5)
    s = await api.get(f"/api/v1/bookings/{g['id']}/review", headers=auth(g["booker"]["token"]))
    assert (s.json()["eligible"], s.json()["reason"]) == (False, "already_reviewed")
    assert s.json()["review"]["rating"] == 5


@pytest.mark.parametrize(
    ("status", "days_ago", "reason"),
    [("confirmed", -1, "not_completed"), ("no_show", 1, "not_completed"), ("completed", 31, "too_late")],
)
async def test_only_completed_recent_games_can_be_reviewed(
    api: AsyncClient, status: str, days_ago: float, reason: str
) -> None:
    g = await completed_game(status=status, days_ago=days_ago)
    r = await post(api, g, {"rating": 4})
    assert r.status_code == 403
    assert r.json()["error"]["details"]["reason"] == reason


async def test_strangers_and_pending_invitees_cannot_review(api: AsyncClient) -> None:
    g = await completed_game()
    stranger = await quick_user()
    assert (await post(api, g, {"rating": 3}, stranger)).status_code == 403
    assert (await api.get(f"/api/v1/bookings/{g['id']}/review", headers=auth(stranger["token"]))).status_code == 403
    pending = await quick_user()
    await C.bookings().update_one(
        {"_id": g["booking"]["_id"]},
        {
            "$push": {
                "players": {
                    "userId": pending["oid"],
                    "email": None,
                    "name": "Pending",
                    "role": "invitee",
                    "inviteStatus": "pending",
                    "shareFils": 0,
                    "paidFils": 0,
                    "coveredByBooker": False,
                    "invitationId": None,
                }
            }
        },
    )
    r = await post(api, g, {"rating": 3}, pending)
    assert r.status_code == 403
    assert r.json()["error"]["details"]["reason"] == "not_a_player"


async def test_validation(api: AsyncClient) -> None:
    g = await completed_game()
    assert (await post(api, g, {"rating": 0})).status_code == 422
    assert (await post(api, g, {"rating": 6})).status_code == 422
    assert (await post(api, g, {"rating": 4, "comment": "x" * 501})).status_code == 422
    assert (await post(api, g, {"rating": 4, "stars": 4})).status_code == 422  # extra keys refused


async def test_edit_and_delete_keep_the_average_right(api: AsyncClient) -> None:
    g = await completed_game()
    rid = (await post(api, g, {"rating": 5})).json()["review"]["id"]
    other = await quick_user()
    assert (
        await api.patch(f"/api/v1/reviews/{rid}", json={"rating": 1}, headers=auth(other["token"]))
    ).status_code == 403

    r = await api.patch(
        f"/api/v1/reviews/{rid}", json={"rating": 3, "comment": "Okay"}, headers=auth(g["booker"]["token"])
    )
    assert r.status_code == 200
    assert (r.json()["club"]["rating"], r.json()["club"]["count"]) == (4.0, 3)  # (9 + 3) / 3
    club = await C.clubs().find_one({"_id": g["club"]["_id"]})
    assert club is not None
    assert (club["ratingSum"], club["ratingCount"]) == (12, 3)

    d = await api.delete(f"/api/v1/reviews/{rid}", headers=auth(g["booker"]["token"]))
    assert d.status_code == 200
    assert (d.json()["club"]["rating"], d.json()["club"]["count"]) == (4.5, 2)
    assert await C.audit_logs().count_documents({"collection": "reviews", "documentId": ObjectId(rid)}) == 3


async def test_report_once_never_your_own(api: AsyncClient) -> None:
    g = await completed_game()
    rid = (await post(api, g, {"rating": 2, "comment": "Meh"})).json()["review"]["id"]
    reporter = await quick_user()
    url = f"/api/v1/reviews/{rid}/report"
    assert (await api.post(url, json={"reason": "spam"}, headers=auth(reporter["token"]))).status_code == 204
    dup = await api.post(url, json={"reason": "other", "note": "again"}, headers=auth(reporter["token"]))
    assert dup.status_code == 409
    assert (await api.post(url, json={"reason": "spam"}, headers=auth(g["booker"]["token"]))).status_code == 403
    assert (await api.post(url, json={"reason": "rude"}, headers=auth(reporter["token"]))).status_code == 422
    assert (await api.post(url, json={"reason": "spam"})).status_code == 401
    doc = await C.reviews().find_one({"_id": ObjectId(rid)})
    assert doc is not None
    assert doc["reportCount"] == 1
