"""Reviews (UC8, FR17): write your own, edit/delete it, report someone else's (BR-80..BR-83)."""

from typing import Any, Literal

from fastapi import APIRouter, Depends, Request
from pydantic import Field

from app.auth.deps import CurrentUser, logged_in, player
from app.core.net import client_ip
from app.db.collections import oid
from app.models.common import In
from app.services import reviews as svc

router = APIRouter(tags=["reviews"])


class ReviewIn(In):
    rating: int = Field(ge=1, le=5)
    comment: str | None = Field(default=None, max_length=500)


class ReviewPatchIn(In):
    rating: int | None = Field(default=None, ge=1, le=5)
    comment: str | None = Field(default=None, max_length=500)


class ReportIn(In):
    reason: Literal["offensive", "spam", "not_about_club", "other"]
    note: str | None = Field(default=None, max_length=300)


@router.get("/bookings/{booking_id}/review")
async def my_review(booking_id: str, user: CurrentUser = Depends(player)) -> dict[str, Any]:
    return await svc.status_for(oid(booking_id), user)


@router.post("/bookings/{booking_id}/review", status_code=201)
async def write_review(
    booking_id: str, body: ReviewIn, request: Request, user: CurrentUser = Depends(player)
) -> dict[str, Any]:
    return await svc.create(oid(booking_id), user, body.rating, body.comment, client_ip(request))


@router.patch("/reviews/{review_id}")
async def edit_review(
    review_id: str, body: ReviewPatchIn, request: Request, user: CurrentUser = Depends(player)
) -> dict[str, Any]:
    return await svc.update(oid(review_id), user, body.rating, body.comment, client_ip(request))


@router.delete("/reviews/{review_id}")
async def delete_review(review_id: str, request: Request, user: CurrentUser = Depends(player)) -> dict[str, Any]:
    return await svc.delete(oid(review_id), user, client_ip(request))


@router.post("/reviews/{review_id}/report", status_code=204)
async def report_review(review_id: str, body: ReportIn, user: CurrentUser = Depends(logged_in)) -> None:
    await svc.report(oid(review_id), user, body.reason, body.note)
