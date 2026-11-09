"""/manager club settings (UC9: FR18, FR19) and daily operations (UC10: FR20-FR22). Writes are audited."""

from typing import Any

from fastapi import APIRouter, Depends, Query, Request, Response

from app.auth.deps import CurrentUser, client_ip, manager
from app.core.errors import AppError
from app.core.time import parse_ymd
from app.db import collections as C
from app.db.collections import oid
from app.models.manager import (
    BlockIn,
    ClubCancelIn,
    ClubPatchIn,
    CourtIn,
    CourtPatchIn,
    PricingIn,
    ScheduleIn,
    SpecialIn,
    StatusIn,
    WalkInIn,
)
from app.services import cancellation, manager_ops
from app.services import manager_settings as svc

router = APIRouter(prefix="/manager", tags=["manager"])


@router.get("/club")
async def get_club(user: CurrentUser = Depends(manager)) -> dict[str, Any]:
    return await svc.club_out(await svc.load_club(user))


@router.patch("/club")
async def patch_club(body: ClubPatchIn, request: Request, user: CurrentUser = Depends(manager)) -> dict[str, Any]:
    return await svc.update_profile(user, body, client_ip(request))


@router.put("/club/schedule")
async def put_schedule(body: ScheduleIn, request: Request, user: CurrentUser = Depends(manager)) -> dict[str, Any]:
    return await svc.update_schedule(user, body, client_ip(request))


@router.put("/club/pricing")
async def put_pricing(body: PricingIn, request: Request, user: CurrentUser = Depends(manager)) -> dict[str, Any]:
    return await svc.update_pricing(user, body, client_ip(request))


@router.post("/club/special-schedules", status_code=201)
async def add_special(body: SpecialIn, request: Request, user: CurrentUser = Depends(manager)) -> dict[str, Any]:
    return await svc.upsert_special(user, body, None, client_ip(request))


@router.patch("/club/special-schedules/{special_id}")
async def edit_special(
    special_id: str, body: SpecialIn, request: Request, user: CurrentUser = Depends(manager)
) -> dict[str, Any]:
    return await svc.upsert_special(user, body, oid(special_id), client_ip(request))


@router.delete("/club/special-schedules/{special_id}")
async def delete_special(
    special_id: str, request: Request, version: int = Query(), user: CurrentUser = Depends(manager)
) -> dict[str, Any]:
    return await svc.delete_special(user, oid(special_id), version, client_ip(request))


@router.post("/club/resubmit")
async def resubmit(request: Request, user: CurrentUser = Depends(manager)) -> dict[str, Any]:
    return await svc.resubmit(user, client_ip(request))


@router.get("/courts")
async def list_courts(user: CurrentUser = Depends(manager)) -> list[dict[str, Any]]:
    club = await svc.load_club(user)
    return [svc.court_out(c) async for c in C.courts().find({"clubId": club["_id"]}).sort("number", 1)]


@router.post("/courts", status_code=201)
async def create_court(body: CourtIn, request: Request, user: CurrentUser = Depends(manager)) -> dict[str, Any]:
    return await svc.create_court(user, body, client_ip(request))


@router.patch("/courts/{court_id}")
async def patch_court(
    court_id: str, body: CourtPatchIn, request: Request, user: CurrentUser = Depends(manager)
) -> dict[str, Any]:
    return await svc.update_court(user, oid(court_id), body, client_ip(request))


@router.post("/courts/{court_id}/blocks", status_code=201)
async def add_block(
    court_id: str, body: BlockIn, request: Request, user: CurrentUser = Depends(manager)
) -> dict[str, Any]:
    return await svc.add_block(user, oid(court_id), body, client_ip(request))


@router.delete("/courts/{court_id}/blocks/{block_id}", status_code=204)
async def remove_block(
    court_id: str, block_id: str, request: Request, user: CurrentUser = Depends(manager)
) -> Response:
    await svc.remove_block(user, oid(court_id), oid(block_id), client_ip(request))
    return Response(status_code=204)


# ---------- daily operations ----------


@router.get("/today")
async def today(date: str | None = Query(default=None), user: CurrentUser = Depends(manager)) -> dict[str, Any]:
    try:
        day = parse_ymd(date) if date else None
    except ValueError as exc:
        raise AppError("VALIDATION_ERROR", "Dates are YYYY-MM-DD.", 422) from exc
    return await manager_ops.today(user, day)


@router.get("/flags")
async def flags(user: CurrentUser = Depends(manager)) -> list[dict[str, Any]]:
    club = await svc.load_club(user)
    return await manager_ops.flags(club["_id"])


@router.get("/bookings/{booking_id}")
async def booking(booking_id: str, user: CurrentUser = Depends(manager)) -> dict[str, Any]:
    return await manager_ops.booking_detail(user, oid(booking_id))


@router.post("/bookings/{booking_id}/status")
async def booking_status(
    booking_id: str, body: StatusIn, request: Request, user: CurrentUser = Depends(manager)
) -> dict[str, Any]:
    return await manager_ops.set_status(user, oid(booking_id), body.action, client_ip(request))


@router.post("/bookings", status_code=201)
async def walk_in(body: WalkInIn, request: Request, user: CurrentUser = Depends(manager)) -> dict[str, Any]:
    return await manager_ops.add_walk_in(user, body, client_ip(request))


@router.post("/bookings/{booking_id}/cancel")
async def club_cancel(
    booking_id: str, body: ClubCancelIn, request: Request, user: CurrentUser = Depends(manager)
) -> dict[str, Any]:
    """BR-51/52: a club cancellation is never late and refunds every card payment in full."""
    await svc.load_club(user)
    r = await cancellation.cancel(oid(booking_id), user, reason=body.reason, ip=client_ip(request), as_club=True)
    return {"id": booking_id, "late": r.late, "refundedFils": r.refunded, "waitlistNotified": r.waitlist_notified}


@router.get("/reports")
async def reports(
    from_: str | None = Query(default=None, alias="from"),
    to: str | None = Query(default=None),
    user: CurrentUser = Depends(manager),
) -> dict[str, Any]:
    return await manager_ops.reports(user, from_, to)


@router.get("/reports.csv")
async def reports_csv(
    from_: str | None = Query(default=None, alias="from"),
    to: str | None = Query(default=None),
    user: CurrentUser = Depends(manager),
) -> Response:
    name, body = await manager_ops.report_csv(user, from_, to)
    return Response(
        content=body,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{name}"', "Cache-Control": "no-store"},
    )
