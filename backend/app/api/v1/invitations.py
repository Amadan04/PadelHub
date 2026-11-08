"""/invitations, /waitlist, /users/search and /me/recent-players (UC4, UC6)."""

import re
from datetime import datetime
from typing import Any

from fastapi import APIRouter, Depends, Header, Query, Request, Response
from fastapi.responses import JSONResponse
from pydantic import Field

from app.auth.deps import CurrentUser, client_ip, logged_in, player, public
from app.core.errors import AppError
from app.core.money import fmt_bhd
from app.core.time import ensure_utc, fmt_range
from app.db import collections as C
from app.db.collections import oid
from app.models.bookings import AcceptIn
from app.models.common import In, ObjectIdStr
from app.services import bookings as bsvc
from app.services import idempotency, invitations, waitlist
from app.services.users import initials

router = APIRouter(tags=["invitations"])


async def _summary(b: dict[str, Any], idx: int) -> dict[str, Any]:
    club = await C.clubs().find_one({"_id": b["clubId"]}) or {}
    court = await C.courts().find_one({"_id": b["courtId"]}) or {}
    p = b["players"][idx]
    return {
        "bookingId": str(b["_id"]),
        "code": b["code"],
        "clubName": club.get("name", ""),
        "clubSlug": club.get("slug", ""),
        "courtNumber": court.get("number"),
        "whenLabel": bsvc.when_text(b),
        "timeLabel": fmt_range(b["slotStart"], b["slotEnd"]),
        "slotStart": b["slotStart"].isoformat().replace("+00:00", "Z"),
        "bookerName": b["players"][0]["name"],
        "payMode": b["payMode"],
        "share": fmt_bhd(p["shareFils"]),
        "shareFils": p["shareFils"],
        "coveredByBooker": p["coveredByBooker"],
        "inviteStatus": p["inviteStatus"],
        "invitationId": str(p["invitationId"]) if p.get("invitationId") else None,
    }


@router.get("/invitations/claim")
async def claim_preview(
    token: str = Query(min_length=10, max_length=200), _: object = Depends(public)
) -> dict[str, Any]:
    info = await invitations.claim_preview(token)
    out = await _summary(info["booking"], info["index"])
    return out | {"email": info["email"], "hasAccount": info["hasAccount"]}


class ClaimIn(In):
    token: str = Field(min_length=10, max_length=200)


@router.post("/invitations/claim")
async def claim(body: ClaimIn, user: CurrentUser = Depends(player)) -> dict[str, Any]:
    inv = await invitations.attach_invite_token(body.token, user.doc)
    if inv is None:
        raise AppError("LINK_EXPIRED", "This invite can't be used. It may have expired or already been claimed.", 410)
    return {"invitationId": str(inv)}


@router.get("/invitations/{invitation_id}")
async def get_invitation(invitation_id: str, user: CurrentUser = Depends(logged_in)) -> dict[str, Any]:
    b, idx = await invitations.get_invitation(oid(invitation_id, "invitation"), user)
    return await _summary(b, idx)


@router.post("/invitations/{invitation_id}/accept")
async def accept(
    invitation_id: str,
    body: AcceptIn,
    request: Request,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    user: CurrentUser = Depends(player),
) -> JSONResponse:
    inv = oid(invitation_id, "invitation")

    async def run() -> tuple[int, Any]:
        r = await invitations.respond(
            inv, user, accept=True, pay_now=body.payNow, card_token=body.cardToken, ip=client_ip(request)
        )
        b = await bsvc.get_for_viewer(r["bookingId"], user)
        return 200, (await bsvc.booking_out(b, user)).model_dump()

    return await idempotency.run(user.id, idempotency_key, {"accept": invitation_id, "pay": body.payNow}, run)


@router.post("/invitations/{invitation_id}/decline", status_code=204)
async def decline(invitation_id: str, request: Request, user: CurrentUser = Depends(player)) -> Response:
    await invitations.respond(
        oid(invitation_id, "invitation"),
        user,
        accept=False,
        pay_now=False,
        card_token=None,
        ip=client_ip(request),
    )
    return Response(status_code=204)


# ---- waitlist ----------------------------------------------------------------------------------------


class WaitlistIn(In):
    clubId: ObjectIdStr
    courtId: ObjectIdStr | None = None
    slotStart: datetime


@router.post("/waitlist", status_code=201)
async def join_waitlist(body: WaitlistIn, user: CurrentUser = Depends(player)) -> dict[str, Any]:
    if body.slotStart.tzinfo is None:
        raise AppError("VALIDATION_ERROR", "slotStart must be in UTC.", 422)
    return await waitlist.join(
        user,
        oid(body.clubId, "club"),
        oid(body.courtId, "court") if body.courtId else None,
        ensure_utc(body.slotStart),
    )


@router.get("/waitlist")
async def my_waitlist(user: CurrentUser = Depends(player)) -> list[dict[str, Any]]:
    return await waitlist.mine(user)


@router.delete("/waitlist/{entry_id}", status_code=204)
async def leave_waitlist(entry_id: str, user: CurrentUser = Depends(player)) -> Response:
    await waitlist.leave(user, oid(entry_id, "waitlist entry"))
    return Response(status_code=204)


# ---- invite search -----------------------------------------------------------------------------------


def _person(u: dict[str, Any]) -> dict[str, Any]:
    return {
        "userId": str(u["_id"]),
        "name": u["name"],
        "initials": initials(u["name"]),
        "username": u["username"],
    }


@router.get("/users/search")
async def search_users(
    q: str = Query(min_length=3, max_length=60), user: CurrentUser = Depends(player)
) -> list[dict[str, Any]]:
    """Exact email or username prefix; never returns emails or phones (D8, D15)."""
    term = q.strip().lower()
    if "@" in term:
        query: dict[str, Any] = {"email": term}
    else:
        query = {"username": {"$regex": "^" + re.escape(term)}}
    query |= {"status": "active", "role": "player", "_id": {"$ne": user.id}}
    return [_person(u) async for u in C.users().find(query, {"name": 1, "username": 1}).limit(8)]


@router.get("/me/recent-players")
async def recent_players(user: CurrentUser = Depends(player)) -> list[dict[str, Any]]:
    """People you've been on a booking with, most recent first (up to 10)."""
    seen: list[Any] = []
    cursor = (
        C.bookings()
        .find({"players.userId": user.id, "status": {"$ne": "cancelled"}}, {"players.userId": 1, "slotStart": 1})
        .sort("slotStart", -1)
        .limit(50)
    )
    async for b in cursor:
        for p in b["players"]:
            uid = p.get("userId")
            if uid and uid != user.id and uid not in seen:
                seen.append(uid)
    users = {u["_id"]: u async for u in C.users().find({"_id": {"$in": seen[:10]}, "status": "active"})}
    return [_person(users[i]) for i in seen[:10] if i in users]
