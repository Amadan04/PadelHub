"""/admin console (UC11: FR22, FR23). Admin-only; every write is audited."""

from typing import Any

from fastapi import APIRouter, Depends, Query, Request

from app.auth.deps import CurrentUser, admin, client_ip
from app.models.admin import AdminCancelIn, RejectIn, SuspendIn, UserPatchIn
from app.services import admin as svc

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/overview")
async def overview(user: CurrentUser = Depends(admin)) -> dict[str, Any]:
    return await svc.overview()


@router.get("/clubs")
async def clubs(
    status: str | None = Query(default=None),
    q: str | None = Query(default=None, max_length=60),
    cursor: str | None = Query(default=None),
    user: CurrentUser = Depends(admin),
) -> dict[str, Any]:
    return await svc.list_clubs(status, q, cursor)


@router.get("/clubs/{club_id}")
async def club(club_id: str, user: CurrentUser = Depends(admin)) -> dict[str, Any]:
    return await svc.get_club(club_id)


@router.post("/clubs/{club_id}/approve")
async def approve(club_id: str, request: Request, user: CurrentUser = Depends(admin)) -> dict[str, Any]:
    return await svc.club_action(user, club_id, "approve", client_ip(request))


@router.post("/clubs/{club_id}/reject")
async def reject(club_id: str, body: RejectIn, request: Request, user: CurrentUser = Depends(admin)) -> dict[str, Any]:
    return await svc.club_action(user, club_id, "reject", client_ip(request), reject=body)


@router.post("/clubs/{club_id}/suspend")
async def suspend(
    club_id: str, body: SuspendIn, request: Request, user: CurrentUser = Depends(admin)
) -> dict[str, Any]:
    return await svc.club_action(user, club_id, "suspend", client_ip(request), reason=body.reason)


@router.post("/clubs/{club_id}/reinstate")
async def reinstate(club_id: str, request: Request, user: CurrentUser = Depends(admin)) -> dict[str, Any]:
    return await svc.club_action(user, club_id, "reinstate", client_ip(request))


@router.get("/users")
async def users(
    q: str | None = Query(default=None, max_length=60),
    role: str | None = Query(default=None),
    status: str | None = Query(default=None),
    cursor: str | None = Query(default=None),
    user: CurrentUser = Depends(admin),
) -> dict[str, Any]:
    return await svc.list_users(q, role, status, cursor)


@router.patch("/users/{user_id}")
async def patch_user(
    user_id: str, body: UserPatchIn, request: Request, user: CurrentUser = Depends(admin)
) -> dict[str, Any]:
    return await svc.patch_user(user, user_id, body, client_ip(request))


@router.get("/reviews")
async def reviews(cursor: str | None = Query(default=None), user: CurrentUser = Depends(admin)) -> dict[str, Any]:
    return await svc.list_reported(cursor)


@router.post("/reviews/{review_id}/remove")
async def remove_review(review_id: str, request: Request, user: CurrentUser = Depends(admin)) -> dict[str, Any]:
    return await svc.moderate(user, review_id, "remove", client_ip(request))


@router.post("/reviews/{review_id}/keep")
async def keep_review(review_id: str, request: Request, user: CurrentUser = Depends(admin)) -> dict[str, Any]:
    return await svc.moderate(user, review_id, "keep", client_ip(request))


@router.get("/audit")
async def audit_log(
    actor: str | None = Query(default=None, max_length=60),
    action: str | None = Query(default=None, max_length=60),
    collection: str | None = Query(default=None, max_length=40),
    from_: str | None = Query(default=None, alias="from"),
    to: str | None = Query(default=None),
    cursor: str | None = Query(default=None),
    user: CurrentUser = Depends(admin),
) -> dict[str, Any]:
    return await svc.list_audit(actor, action, collection, from_, to, cursor)


@router.post("/bookings/{booking_id}/cancel")
async def cancel_booking(
    booking_id: str, body: AdminCancelIn, request: Request, user: CurrentUser = Depends(admin)
) -> dict[str, Any]:
    return await svc.admin_cancel(user, booking_id, body.reason, client_ip(request))
