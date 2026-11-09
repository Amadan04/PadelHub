"""/bookings (UC3-UC5) and the public /b/{code} link."""

from datetime import datetime
from typing import Any, Literal

from fastapi import APIRouter, Depends, Header, Query, Request
from fastapi.responses import JSONResponse, Response

from app.auth.deps import CurrentUser, client_ip, logged_in, public, verified_player
from app.core.errors import AppError
from app.core.money import fils_from_decimal, to_str
from app.core.ratelimit import BOOKING_LIMIT, limiter
from app.core.time import ensure_utc, fmt_range
from app.db import collections as C
from app.db.collections import oid
from app.models.bookings import (
    AddInviteeIn,
    BookingIn,
    BookingOut,
    BookingPage,
    CancelIn,
    CashIn,
    PayIn,
    PublicBookingOut,
    ShareOut,
)
from app.services import booking_money, cancellation, idempotency, invitations, jobs
from app.services import bookings as svc

router = APIRouter(tags=["bookings"])


@router.post("/bookings", status_code=201, response_model=BookingOut)
@limiter.limit(BOOKING_LIMIT)
async def create_booking(
    body: BookingIn,
    request: Request,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    user: CurrentUser = Depends(verified_player),
) -> JSONResponse:
    async def run() -> tuple[int, Any]:
        b = await svc.create_booking(user, body, client_ip(request))
        return 201, (await svc.booking_out(b, user)).model_dump()

    payload = body.model_dump(exclude={"cardToken"}) | {"hasCard": bool(body.cardToken)}
    return await idempotency.run(user.id, idempotency_key, payload, run)


@router.get("/bookings", response_model=BookingPage)
async def list_bookings(
    scope: Literal["upcoming", "past"] = "upcoming",
    cursor: str | None = Query(default=None, max_length=40),
    limit: int = Query(default=30, ge=1, le=100),
    user: CurrentUser = Depends(logged_in),
) -> BookingPage:
    jobs.maybe_run()  # statuses (completed) and invites (expired) are fresh when the list is read
    before = None
    if cursor:
        try:
            before = ensure_utc(datetime.fromisoformat(cursor.replace("Z", "+00:00")))
        except ValueError as exc:
            raise AppError("VALIDATION_ERROR", "Bad cursor.", 422) from exc
    docs = await svc.list_mine(user, scope, before, limit)
    more = len(docs) > limit
    docs = docs[:limit]
    items = [await svc.booking_out(b, user, with_refund=False) for b in docs]
    return BookingPage(items=items, nextCursor=items[-1].slotStart if more and items else None)


@router.get("/bookings/{booking_id}", response_model=BookingOut)
async def get_booking(booking_id: str, user: CurrentUser = Depends(logged_in)) -> BookingOut:
    b = await svc.get_for_viewer(oid(booking_id, "booking"), user)
    return await svc.booking_out(b, user)


@router.get("/bookings/{booking_id}/share", response_model=ShareOut)
async def share(booking_id: str, user: CurrentUser = Depends(logged_in)) -> ShareOut:
    b = await svc.get_for_viewer(oid(booking_id, "booking"), user)
    club = await C.clubs().find_one({"_id": b["clubId"]}) or {}
    court = await C.courts().find_one({"_id": b["courtId"]}) or {}
    return svc.share_text(b, club, court, svc.viewer_role(b, user)[1])


@router.get("/bookings/{booking_id}/calendar.ics")
async def calendar(booking_id: str, user: CurrentUser = Depends(logged_in)) -> Response:
    b = await svc.get_for_viewer(oid(booking_id, "booking"), user)
    club = await C.clubs().find_one({"_id": b["clubId"]}) or {}
    court = await C.courts().find_one({"_id": b["courtId"]}) or {}
    return Response(
        svc.ics(b, club, court),
        media_type="text/calendar; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="PadelHub-{b["code"]}.ics"'},
    )


@router.get("/b/{code}", response_model=PublicBookingOut)
async def public_booking(code: str, user: CurrentUser | None = Depends(public)) -> PublicBookingOut:
    b = await C.bookings().find_one({"code": code.upper()[:10]})
    if not b:
        raise AppError("NOT_FOUND", "That booking link isn't valid.", 404)
    club = await C.clubs().find_one({"_id": b["clubId"]}) or {}
    court = await C.courts().find_one({"_id": b["courtId"]}) or {}
    on_it = user is not None and svc.viewer_role(b, user)[0] != "none"
    return PublicBookingOut(
        code=b["code"],
        clubName=club.get("name", ""),
        clubSlug=club.get("slug", ""),
        courtNumber=int(court.get("number", 0)),
        whenLabel=svc.when_text(b),
        timeLabel=fmt_range(b["slotStart"], b["slotEnd"]),
        status=b["status"],
        bookingId=str(b["_id"]) if on_it else None,
    )


class CancelOut(BookingOut):
    late: bool
    refundedFils: int
    waitlistNotified: int


@router.post("/bookings/{booking_id}/cancel", response_model=CancelOut)
async def cancel_booking(
    booking_id: str, body: CancelIn, request: Request, user: CurrentUser = Depends(logged_in)
) -> CancelOut:
    res = await cancellation.cancel(oid(booking_id, "booking"), user, reason=body.reason, ip=client_ip(request))
    out = await svc.booking_out(res.booking, user, with_refund=False)
    return CancelOut(
        **out.model_dump(), late=res.late, refundedFils=res.refunded, waitlistNotified=res.waitlist_notified
    )


@router.post("/bookings/{booking_id}/payments", response_model=BookingOut)
async def pay_share(
    booking_id: str,
    body: PayIn,
    request: Request,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    user: CurrentUser = Depends(logged_in),
) -> JSONResponse:
    bid = oid(booking_id, "booking")

    async def run() -> tuple[int, Any]:
        await booking_money.pay(bid, user, body.playerIndex, body.cardToken, client_ip(request))
        b = await svc.get_for_viewer(bid, user)
        return 200, (await svc.booking_out(b, user)).model_dump()

    payload = {"booking": booking_id, "playerIndex": body.playerIndex}
    return await idempotency.run(user.id, idempotency_key, payload, run)


@router.get("/bookings/{booking_id}/payments")
async def ledger(booking_id: str, user: CurrentUser = Depends(logged_in)) -> list[dict[str, Any]]:
    b = await svc.get_for_viewer(oid(booking_id, "booking"), user)
    role, my_index = svc.viewer_role(b, user)
    rows = []
    async for p in C.payments().find({"bookingId": b["_id"]}).sort("createdAt", 1):
        if role == "invitee" and p.get("playerIndex") != my_index and p.get("payerId") != user.id:
            continue
        rows.append(
            {
                "id": str(p["_id"]),
                "type": p["type"],
                "method": p["method"],
                "amount": to_str(fils_from_decimal(p["amount"])),
                "card": p.get("card"),
                "playerIndex": p.get("playerIndex"),
                "createdAt": p["createdAt"].isoformat().replace("+00:00", "Z"),
            }
        )
    return rows


@router.post("/bookings/{booking_id}/players/{index}/cash", response_model=BookingOut)
async def mark_cash(
    booking_id: str, index: int, body: CashIn, request: Request, user: CurrentUser = Depends(logged_in)
) -> BookingOut:
    bid = oid(booking_id, "booking")
    await booking_money.mark_cash(bid, user, index, body.paid, client_ip(request))
    return await svc.booking_out(await svc.get_for_viewer(bid, user), user)


@router.post("/bookings/{booking_id}/invitees", response_model=BookingOut)
async def add_invitee(
    booking_id: str, body: AddInviteeIn, request: Request, user: CurrentUser = Depends(logged_in)
) -> BookingOut:
    bid = oid(booking_id, "booking")
    await invitations.add_invitee(bid, user, body, client_ip(request))
    return await svc.booking_out(await svc.get_for_viewer(bid, user), user)


@router.delete("/bookings/{booking_id}/invitees/{index}", response_model=BookingOut)
async def withdraw_invitee(
    booking_id: str, index: int, request: Request, user: CurrentUser = Depends(logged_in)
) -> BookingOut:
    bid = oid(booking_id, "booking")
    await invitations.withdraw(bid, user, index, client_ip(request))
    return await svc.booking_out(await svc.get_for_viewer(bid, user), user)


@router.post("/bookings/{booking_id}/leave", status_code=204)
async def leave_game(booking_id: str, request: Request, user: CurrentUser = Depends(logged_in)) -> Response:
    await invitations.leave(oid(booking_id, "booking"), user, client_ip(request))
    return Response(status_code=204)
