"""/manager club settings (UC9: FR18, FR19). Every write is versioned and audited."""

from typing import Any

from fastapi import APIRouter, Depends, Query, Request, Response

from app.auth.deps import CurrentUser, client_ip, manager
from app.db import collections as C
from app.db.collections import oid
from app.models.manager import BlockIn, ClubPatchIn, CourtIn, CourtPatchIn, PricingIn, ScheduleIn, SpecialIn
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
