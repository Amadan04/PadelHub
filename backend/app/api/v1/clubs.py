"""Public club search, details and availability (UC2)."""

from datetime import datetime

from fastapi import APIRouter, Depends, Query

from app.auth.deps import CurrentUser, public
from app.core.errors import AppError
from app.core.time import ensure_utc
from app.db.collections import oid
from app.models.clubs import AlternativesOut, AvailabilityOut, ClubDetail, ReviewPage, SearchOut, StatsOut
from app.models.play import GlanceOut
from app.services import clubs as svc
from app.services import play

router = APIRouter(tags=["clubs"])


@router.get("/clubs", response_model=SearchOut)
async def search_clubs(
    date: str | None = Query(default=None, max_length=10),
    time: str | None = Query(default=None, pattern=r"^([01]\d|2[0-3]):[0-5]\d$"),
    gov: str | None = Query(default=None, max_length=20),
    type: str | None = Query(default=None, max_length=10),
    q: str | None = Query(default=None, max_length=60),
    user: CurrentUser | None = Depends(public),
) -> SearchOut:
    return await svc.search(
        day=svc.parse_date(date), time=time, gov=gov, ctype=type, q=q, user_id=user.id if user else None
    )


@router.get("/clubs/stats", response_model=StatsOut)
async def club_stats(_: object = Depends(public)) -> StatsOut:
    return await svc.stats()


@router.get("/clubs/glance", response_model=GlanceOut)
async def clubs_glance(
    date: str | None = Query(default=None, max_length=10),
    time: str = Query(default="20:30", pattern=r"^([01]\d|2[0-3]):[0-5]\d$"),
    _: object = Depends(public),
) -> GlanceOut:
    """Play tab heatmap (P-29): free courts per club for six slots around `time`."""
    return await play.glance(svc.parse_date(date), time)


@router.get("/clubs/{slug}/reviews", response_model=ReviewPage)
async def club_reviews(
    slug: str,
    cursor: str | None = Query(default=None, max_length=40),
    user: CurrentUser | None = Depends(public),
) -> ReviewPage:
    return await svc.reviews(slug, user.id if user else None, cursor)


@router.get("/clubs/{slug}", response_model=ClubDetail)
async def club_detail(
    slug: str, date: str | None = Query(default=None, max_length=10), _: object = Depends(public)
) -> ClubDetail:
    return await svc.club_detail(slug, svc.parse_date(date))


@router.get("/clubs/{slug}/availability", response_model=AvailabilityOut)
async def club_availability(
    slug: str,
    date: str | None = Query(default=None, max_length=10),
    user: CurrentUser | None = Depends(public),
) -> AvailabilityOut:
    return await svc.availability(slug, svc.parse_date(date), user.id if user else None)


@router.get("/availability/alternatives", response_model=AlternativesOut)
async def alternatives(
    clubId: str, slotStart: datetime, courtId: str | None = None, _: object = Depends(public)
) -> AlternativesOut:
    if courtId is not None:
        oid(courtId, "court")
    if slotStart.tzinfo is None:
        raise AppError("VALIDATION_ERROR", "slotStart must include a timezone (UTC).", 422)
    return await svc.alternatives(oid(clubId, "club"), ensure_utc(slotStart))
