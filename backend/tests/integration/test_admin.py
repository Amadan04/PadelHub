"""UC11 admin console: club lifecycle (BR-90, BR-100), users and roles (BR-101), review moderation (BR-83),
audit log (BR-102)."""

from datetime import timedelta
from typing import Any

import pytest
from bson import ObjectId
from httpx import AsyncClient

from app.core.money import to_d128
from app.core.time import utcnow
from app.db import collections as C
from tests.builders import make_booking, make_club
from tests.factories import auth, quick_user

pytestmark = pytest.mark.db

A = "/api/v1/admin"


async def admin_user() -> dict[str, Any]:
    return await quick_user(role="admin", name="Ziyad Admin")


async def pending_club() -> tuple[dict[str, Any], dict[str, Any]]:
    mgr = await quick_user(role="club_manager", name="Jaffar Ebrahim")
    club = await make_club(status="pending", manager_id=mgr["oid"], courts=3)
    await C.users().update_one({"_id": mgr["oid"]}, {"$set": {"clubId": club["_id"]}})
    return mgr, club


async def test_admin_only(api: AsyncClient) -> None:
    player = await quick_user()
    mgr = await quick_user(role="club_manager")
    for u in (player, mgr):
        assert (await api.get(f"{A}/clubs", headers=auth(u["token"]))).status_code == 403
        assert (await api.get(f"{A}/audit", headers=auth(u["token"]))).status_code == 403


async def test_approve_makes_a_pending_club_public_and_notifies(api: AsyncClient) -> None:
    adm = await admin_user()
    mgr, club = await pending_club()
    h = auth(adm["token"])
    r = await api.get(f"{A}/clubs", params={"status": "pending", "q": club["name"]}, headers=h)
    row = next(c for c in r.json()["items"] if c["id"] == str(club["_id"]))
    assert row["courts"] == 3
    assert row["manager"]["name"] == "Jaffar Ebrahim"
    assert set(row["checks"]) == {"crDocument", "phoneVerified"}
    assert (await api.get(f"/api/v1/clubs/{club['slug']}")).status_code == 404  # not public yet

    r = await api.post(f"{A}/clubs/{club['_id']}/approve", headers=h)
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "approved"
    assert (await api.get(f"/api/v1/clubs/{club['slug']}")).status_code == 200
    n = await C.notifications().find_one({"userId": mgr["oid"], "type": "club_approved"})
    assert n is not None
    assert n["title"] == "Your club is live"
    assert await C.audit_logs().count_documents({"action": "club.approve", "documentId": club["_id"]}) == 1
    # approving twice is refused
    assert (await api.post(f"{A}/clubs/{club['_id']}/approve", headers=h)).status_code == 409


async def test_reject_with_reason_then_resubmit_returns_to_pending(api: AsyncClient) -> None:
    adm = await admin_user()
    mgr, club = await pending_club()
    h = auth(adm["token"])
    url = f"{A}/clubs/{club['_id']}/reject"
    assert (await api.post(url, json={"reasonCode": "other"}, headers=h)).status_code == 422
    r = await api.post(url, json={"reasonCode": "address_unclear", "note": "Add the road number."}, headers=h)
    assert r.status_code == 200, r.text
    assert r.json()["rejection"] == {"reasonCode": "address_unclear", "note": "Add the road number."}
    n = await C.notifications().find_one({"userId": mgr["oid"], "type": "club_rejected"})
    assert n is not None
    assert n["body"] == "Changes needed: Address or location unclear. Add the road number. Fix and resubmit."
    # manager sees it, then resubmits
    me = await api.get("/api/v1/manager/club", headers=auth(mgr["token"]))
    assert me.json()["status"] == "rejected"
    r = await api.post("/api/v1/manager/club/resubmit", headers=auth(mgr["token"]))
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "pending"


async def test_suspend_and_reinstate(api: AsyncClient) -> None:
    adm = await admin_user()
    club = await make_club()
    h = auth(adm["token"])
    assert (await api.post(f"{A}/clubs/{club['_id']}/suspend", json={}, headers=h)).status_code == 422
    r = await api.post(f"{A}/clubs/{club['_id']}/suspend", json={"reason": "Safety check"}, headers=h)
    assert r.json()["status"] == "suspended"
    assert (await api.get(f"/api/v1/clubs/{club['slug']}")).status_code == 404
    assert (await api.post(f"{A}/clubs/{club['_id']}/reinstate", headers=h)).json()["status"] == "approved"


async def test_user_search_by_email_and_phone_digits(api: AsyncClient) -> None:
    adm = await admin_user()
    u = await quick_user(name="Searchable Person")
    h = auth(adm["token"])
    by_email = (await api.get(f"{A}/users", params={"q": u["doc"]["email"][:8]}, headers=h)).json()["items"]
    assert any(x["id"] == u["id"] for x in by_email)
    digits = u["doc"]["phone"][-7:]
    by_phone = (await api.get(f"{A}/users", params={"q": digits}, headers=h)).json()["items"]
    assert [x["id"] for x in by_phone] == [u["id"]]
    managers = (await api.get(f"{A}/users", params={"role": "club_manager"}, headers=h)).json()["items"]
    assert all(x["role"] == "club_manager" for x in managers)


async def test_role_change_needs_a_club_and_ends_old_sessions(api: AsyncClient) -> None:
    adm = await admin_user()
    u = await quick_user()
    club = await make_club()
    h = auth(adm["token"])
    url = f"{A}/users/{u['id']}"
    assert (await api.patch(url, json={"role": "club_manager"}, headers=h)).status_code == 422
    r = await api.patch(url, json={"role": "club_manager", "clubId": str(club["_id"])}, headers=h)
    assert r.status_code == 200, r.text
    assert r.json()["club"]["name"] == club["name"]
    c = await C.clubs().find_one({"_id": club["_id"]})
    assert c is not None
    assert u["oid"] in c["managerIds"]
    # the old token (player role) no longer works
    assert (await api.get("/api/v1/me", headers=auth(u["token"]))).status_code == 401
    r = await api.patch(url, json={"role": "player"}, headers=h)
    assert r.json()["club"] is None
    c = await C.clubs().find_one({"_id": club["_id"]})
    assert c is not None
    assert u["oid"] not in c["managerIds"]
    assert await C.audit_logs().count_documents({"action": "user.role", "documentId": u["oid"]}) == 2


async def test_admin_cannot_demote_or_deactivate_self(api: AsyncClient) -> None:
    adm = await admin_user()
    h = auth(adm["token"])
    for body in ({"role": "player"}, {"status": "deactivated"}):
        r = await api.patch(f"{A}/users/{adm['id']}", json=body, headers=h)
        assert r.status_code == 403


async def test_deactivate_cancels_future_bookings_with_refunds(api: AsyncClient) -> None:
    adm = await admin_user()
    u = await quick_user()
    club = await make_club(courts=1)
    start = utcnow() + timedelta(days=2)
    b = await make_booking(
        club, club["courts"][0], start.replace(second=0, microsecond=0), business_date="2099-01-01", booker_id=u["oid"]
    )
    r = await api.patch(f"{A}/users/{u['id']}", json={"status": "deactivated"}, headers=auth(adm["token"]))
    assert r.status_code == 200, r.text
    assert r.json()["bookingsCancelled"] == 1
    doc = await C.bookings().find_one({"_id": b["_id"]})
    assert doc is not None
    assert (doc["status"], doc["lateCancellation"]) == ("cancelled", False)
    assert (await api.get("/api/v1/me", headers=auth(u["token"]))).status_code in (401, 403)
    assert await C.notifications().count_documents({"userId": u["oid"], "type": "account_status"}) == 1
    r = await api.patch(f"{A}/users/{u['id']}", json={"status": "active"}, headers=auth(adm["token"]))
    assert r.json()["status"] == "active"


async def _reported_review(club: dict[str, Any], rating: int, reasons: list[str]) -> dict[str, Any]:
    author = await quick_user(name="Review Author")
    doc = {
        "_id": ObjectId(),
        "clubId": club["_id"],
        "bookingId": ObjectId(),
        "userId": author["oid"],
        "rating": rating,
        "comment": "Rude staff!!",
        "reports": [{"userId": ObjectId(), "reason": r, "note": None, "at": utcnow()} for r in reasons],
        "reportCount": len(reasons),
        "status": "visible",
        "removedBy": None,
        "createdAt": utcnow(),
        "updatedAt": None,
    }
    await C.reviews().insert_one(doc)
    await C.clubs().update_one({"_id": club["_id"]}, {"$inc": {"ratingSum": rating, "ratingCount": 1}})
    return {"doc": doc, "author": author}


async def test_remove_recalculates_rating_and_notifies_keep_clears_reports(api: AsyncClient) -> None:
    adm = await admin_user()
    club = await make_club(rating=(8, 2))  # 4.0 before the reported review
    bad = await _reported_review(club, 1, ["offensive", "offensive", "spam"])
    ok = await _reported_review(club, 5, ["spam"])
    h = auth(adm["token"])
    items = (await api.get(f"{A}/reviews", headers=h)).json()["items"]
    row = next(x for x in items if x["id"] == str(bad["doc"]["_id"]))
    assert (row["reportCount"], row["topReason"], row["topReasonLabel"]) == (3, "offensive", "offensive language")
    assert (await api.get(f"{A}/overview", headers=h)).json()["reportedReviews"] >= 2

    assert (await api.post(f"{A}/reviews/{bad['doc']['_id']}/remove", headers=h)).status_code == 200
    c = await C.clubs().find_one({"_id": club["_id"]})
    assert c is not None
    assert (c["ratingSum"], c["ratingCount"]) == (13, 3)
    assert await C.notifications().count_documents({"userId": bad["author"]["oid"], "type": "review_removed"}) == 1
    assert (await api.post(f"{A}/reviews/{bad['doc']['_id']}/remove", headers=h)).status_code == 404

    assert (await api.post(f"{A}/reviews/{ok['doc']['_id']}/keep", headers=h)).status_code == 200
    kept = await C.reviews().find_one({"_id": ok["doc"]["_id"]})
    assert kept is not None
    assert (kept["status"], kept["reportCount"], kept["reports"]) == ("visible", 0, [])
    ids = [x["id"] for x in (await api.get(f"{A}/reviews", headers=h)).json()["items"]]
    assert str(ok["doc"]["_id"]) not in ids
    assert str(bad["doc"]["_id"]) not in ids


async def test_audit_filters_and_redaction(api: AsyncClient) -> None:
    adm = await admin_user()
    mgr, club = await pending_club()
    h = auth(adm["token"])
    await api.post(f"{A}/clubs/{club['_id']}/approve", headers=h)
    await C.audit_logs().insert_one(
        {
            "actorId": adm["oid"],
            "actorRole": "admin",
            "action": "user.test",
            "collection": "users",
            "documentId": mgr["oid"],
            "summary": "phone check",
            "before": {"phone": "•••••••1234", "price": to_d128(1500)},
            "after": None,
            "ip": "127.0.0.1",
            "timestamp": utcnow(),
        }
    )
    r = await api.get(f"{A}/audit", params={"action": "club.", "collection": "clubs", "actor": "Ziyad"}, headers=h)
    assert r.status_code == 200, r.text
    rows = r.json()["items"]
    assert rows
    assert all(x["action"].startswith("club.") and x["collection"] == "clubs" for x in rows)
    mine = next(x for x in rows if x["documentId"] == str(club["_id"]))
    assert mine["actor"]["name"] == "Ziyad Admin"
    assert mine["before"] == {"status": "pending"}
    t = (await api.get(f"{A}/audit", params={"action": "user.test"}, headers=h)).json()["items"][0]
    assert t["before"] == {"phone": "•••••••1234", "price": "1.500"}
    assert (await api.get(f"{A}/audit", params={"from": "nope"}, headers=h)).status_code == 422
