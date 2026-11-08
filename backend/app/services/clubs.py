"""Club search, details and alternatives (UC2: FR04, FR05; BR-21, BR-22)."""

import re
from datetime import date, datetime, timedelta
from typing import Any

from bson import ObjectId

from app.core.errors import AppError
from app.core.money import fils_from_decimal, to_str
from app.core.time import fmt_hhmm, iso_z, local_today, parse_hhmm, utcnow, weekday_sun0
from app.db import collections as C
from app.models.clubs import (
    AlternativesOut,
    AltSlot,
    AvailabilityOut,
    CellOut,
    ClubCard,
    ClubDetail,
    CourtOut,
    MatchedSlot,
    Nearest,
    OtherClubTime,
    ReviewItem,
    ReviewPage,
    SearchOut,
    SearchSummary,
    SlotOut,
    StatsOut,
)
from app.services.avail_rules import match_slot, nearest_free
from app.services.availability import Matrix, build_matrix, club_matrix, load_day
from app.services.pricing import effective_bands, peak_label
from app.services.slots import effective_schedule

GOVERNORATES = ("Capital", "Muharraq", "Northern", "Southern")


def court_type(courts: list[dict[str, Any]]) -> str:
    kinds = {c["type"] for c in courts}
    if kinds == {"indoor"}:
        return "Indoor"
    if kinds == {"outdoor"}:
        return "Outdoor"
    return "Indoor & outdoor" if kinds else "—"


def rating(club: dict[str, Any]) -> float | None:
    n = int(club.get("ratingCount", 0))
    return round(club.get("ratingSum", 0) / n, 2) if n else None


def from_price(club: dict[str, Any], courts: list[dict[str, Any]]) -> int:
    """BR-13: lowest slot price the club charges (club bands, court overrides)."""
    bands = list(club.get("priceBands") or [])
    for c in courts:
        bands += list(c.get("priceBands") or [])
    prices = [fils_from_decimal(b["price"]) for b in bands]
    return min(prices) if prices else 0


def hours_label(club: dict[str, Any], day: date) -> str:
    sch = effective_schedule(club, day)
    if sch.closed:
        return "Closed today"
    open_h, open_m = divmod(sch.open_min, 60)
    return f"Open {open_h}:{open_m:02d} – {fmt_hhmm(sch.close_min)}"


def peak_text(club: dict[str, Any], day: date) -> str | None:
    sch = effective_schedule(club, day)
    peak = peak_label(effective_bands(club, None, sch), weekday_sun0(day))
    return f"Peak from {peak[0]} · BHD {to_str(peak[1])}" if peak else None


def court_out(c: dict[str, Any]) -> CourtOut:
    return CourtOut(id=str(c["_id"]), number=c["number"], name=c["name"], type=c["type"], surface=c["surface"])


async def get_public_club(slug_or_id: str) -> dict[str, Any]:
    query: dict[str, Any] = {"slug": slug_or_id}
    if re.fullmatch(r"[0-9a-f]{24}", slug_or_id):
        query = {"$or": [{"slug": slug_or_id}, {"_id": ObjectId(slug_or_id)}]}
    club = await C.clubs().find_one(query)
    if not club or club["status"] != "approved":
        raise AppError("NOT_FOUND", "That club doesn't exist.", 404)
    return club


def parse_date(value: str | None) -> date:
    if not value:
        return local_today()
    try:
        return date.fromisoformat(value)
    except ValueError as exc:
        raise AppError("VALIDATION_ERROR", "Use a date like 2026-11-12.", 422) from exc


async def club_detail(slug: str, day: date | None = None) -> ClubDetail:
    club = await get_public_club(slug)
    day = day or local_today()
    courts = [c async for c in C.courts().find({"clubId": club["_id"], "isActive": True}).sort("number", 1)]
    return ClubDetail(
        id=str(club["_id"]),
        slug=club["slug"],
        name=club["name"],
        area=club["area"],
        governorate=club["governorate"],
        address=club["address"],
        type=court_type(courts),
        amenities=list(club.get("amenities") or []),
        photos=[{"url": p["url"], "alt": p["alt"]} for p in club.get("photos") or []],
        hoursLabel=hours_label(club, day),
        peakLabel=peak_text(club, day),
        rating=rating(club),
        reviewCount=int(club.get("ratingCount", 0)),
        courts=[court_out(c) for c in courts],
        status=club["status"],
        cancellationDeadlineHours=int(club.get("cancellationDeadlineHours", 6)),
        bookingHorizonDays=int(club.get("bookingHorizonDays", 14)),
        fromPrice=to_str(from_price(club, courts)),
    )


def matrix_out(m: Matrix) -> AvailabilityOut:
    return AvailabilityOut(
        clubId=str(m.club["_id"]),
        businessDate=m.business_date.isoformat(),
        closed=m.schedule.closed,
        specialLabel=m.schedule.label,
        peakLabel=peak_text(m.club, m.business_date),
        courts=[court_out(c) for c in m.courts],
        slots=[
            SlotOut(
                start=iso_z(s.slot.start),
                end=iso_z(s.slot.end),
                label=fmt_hhmm(s.slot.start_min),
                price=to_str(s.price),
                freeCourts=s.free_courts,
                hot=s.hot,
                waiting=s.waiting,
                status=s.status,
            )
            for s in m.slots
        ],
        cells=[[CellOut(status=c.status, price=to_str(c.price)) for c in row] for row in m.cells],
    )


async def availability(slug: str, day: date, user_id: ObjectId | None) -> AvailabilityOut:
    club = await get_public_club(slug)
    return matrix_out(await club_matrix(club, day, user_id=user_id))


async def search(
    *,
    day: date,
    time: str | None,
    gov: str | None,
    ctype: str | None,
    q: str | None,
    user_id: ObjectId | None = None,
    now: datetime | None = None,
) -> SearchOut:
    now = now or utcnow()
    wanted = parse_hhmm(time) if time else _default_time(day, now)
    query: dict[str, Any] = {"status": "approved"}
    if gov and gov != "All":
        if gov not in GOVERNORATES:
            raise AppError("VALIDATION_ERROR", "Unknown governorate.", 422)
        query["governorate"] = gov
    if q:
        rx = re.escape(q.strip()[:60])
        query["$or"] = [{"name": {"$regex": rx, "$options": "i"}}, {"area": {"$regex": rx, "$options": "i"}}]
    clubs = [c async for c in C.clubs().find(query)]
    data = await load_day([c["_id"] for c in clubs], day)
    matrices: list[Matrix] = []
    for club in clubs:
        courts = data.courts.get(club["_id"], [])
        if ctype and ctype.lower() in ("indoor", "outdoor") and not any(c["type"] == ctype.lower() for c in courts):
            continue
        if not courts:
            continue
        matrices.append(build_matrix(club, day, data, now=now, user_id=user_id))

    matched: list[tuple[Matrix, int]] = []
    for m in matrices:
        idx = match_slot([s.slot.start_min for s in m.slots], wanted)
        if idx is not None and m.slots[idx].status != "past":
            matched.append((m, idx))

    cards: list[ClubCard] = []
    total_free = 0
    for m, idx in matched:
        s = m.slots[idx]
        total_free += s.free_courts
        starts = [x.slot.start for x in m.slots]
        open_flags = [x.status == "open" for x in m.slots]
        nearest = None
        if s.free_courts == 0:
            near_idx = nearest_free(starts, open_flags, s.slot.start, limit=1)
            other = _other_club_same_time(matched, m, wanted)
            nearest = Nearest(
                sameClub=iso_z(starts[near_idx[0]]) if near_idx else None,
                otherClub=other,
            )
        quick = sorted(nearest_free(starts, open_flags, s.slot.start, limit=3 if s.free_courts == 0 else 2))
        quick_times = sorted({iso_z(starts[i]) for i in quick} | ({iso_z(s.slot.start)} if s.free_courts else set()))[
            :3
        ]
        photos = m.club.get("photos") or []
        cards.append(
            ClubCard(
                id=str(m.club["_id"]),
                slug=m.club["slug"],
                name=m.club["name"],
                area=m.club["area"],
                governorate=m.club["governorate"],
                type=court_type(m.courts),
                rating=rating(m.club),
                reviewCount=int(m.club.get("ratingCount", 0)),
                fromPrice=to_str(from_price(m.club, m.courts)),
                photo={"url": photos[0]["url"], "alt": photos[0]["alt"]} if photos else None,
                matchedSlot=MatchedSlot(
                    start=iso_z(s.slot.start),
                    end=iso_z(s.slot.end),
                    freeCourts=s.free_courts,
                    hot=s.hot,
                    price=to_str(s.price),
                ),
                nearest=nearest,
                quickTimes=quick_times,
            )
        )
    cards.sort(key=lambda c: (c.matchedSlot.freeCourts == 0, -(c.rating or 0), c.name))
    return SearchOut(
        summary=SearchSummary(clubs=len(cards), freeCourts=total_free, time=fmt_hhmm(wanted), date=day.isoformat()),
        items=cards,
    )


def _default_time(day: date, now: datetime) -> int:
    """Next half hour at least 30 min from now (today), else 20:30 (D4a, spec 07 1d)."""
    if day != (now + timedelta(hours=3)).date():
        return 20 * 60 + 30
    local = now + timedelta(hours=3)
    m = local.hour * 60 + local.minute + 30
    m = ((m + 29) // 30) * 30
    return min(m, 23 * 60 + 30)


def _other_club_same_time(matched: list[tuple[Matrix, int]], current: Matrix, wanted: int) -> OtherClubTime | None:
    options = [(m, i) for m, i in matched if m.club["_id"] != current.club["_id"] and m.slots[i].free_courts > 0]
    options.sort(key=lambda x: (-(rating(x[0].club) or 0), x[0].club["name"]))
    if not options:
        return None
    m, i = options[0]
    return OtherClubTime(
        clubId=str(m.club["_id"]),
        slug=m.club["slug"],
        name=m.club["name"],
        start=iso_z(m.slots[i].slot.start),
    )


async def alternatives(club_id: ObjectId, slot_start: datetime, limit: int = 3) -> AlternativesOut:
    """BR-22: nearest free slots at the same club that day, and the same time at other clubs."""
    club = await C.clubs().find_one({"_id": club_id})
    if not club:
        raise AppError("NOT_FOUND", "That club doesn't exist.", 404)
    day = (slot_start + timedelta(hours=3)).date()
    from app.services.slots import find_slot

    slot = find_slot(club, slot_start)
    if slot:
        day = slot.business_date
    m = await club_matrix(club, day)
    same: list[AltSlot] = []
    starts = [s.slot.start for s in m.slots]
    open_flags = [s.status == "open" for s in m.slots]
    for j in nearest_free(starts, open_flags, slot_start, limit=limit):
        for ci, court in enumerate(m.courts):
            if m.cells[ci][j].status == "free":
                same.append(_alt(club, court, m.slots[j].slot.start, m.cells[ci][j].price))
                break
    others: list[AltSlot] = []
    wanted = slot.start_min if slot else (slot_start + timedelta(hours=3)).hour * 60
    other_clubs = [c async for c in C.clubs().find({"status": "approved", "_id": {"$ne": club_id}})]
    if other_clubs:
        data = await load_day([c["_id"] for c in other_clubs], day)
        ranked = sorted(other_clubs, key=lambda c: (-(rating(c) or 0), c["name"]))
        for oc in ranked:
            om = build_matrix(oc, day, data)
            idx = match_slot([s.slot.start_min for s in om.slots], wanted)
            if idx is None or om.slots[idx].free_courts == 0:
                continue
            for ci, court in enumerate(om.courts):
                if om.cells[ci][idx].status == "free":
                    others.append(_alt(oc, court, om.slots[idx].slot.start, om.cells[ci][idx].price))
                    break
            if len(others) >= limit:
                break
    return AlternativesOut(sameClub=same, otherClubs=others)


def _alt(club: dict[str, Any], court: dict[str, Any], start: datetime, price: int) -> AltSlot:
    return AltSlot(
        clubId=str(club["_id"]),
        slug=club["slug"],
        name=club["name"],
        courtId=str(court["_id"]),
        courtNumber=court["number"],
        start=iso_z(start),
        price=to_str(price),
    )


TONIGHT_FROM = 18 * 60


async def stats(now: datetime | None = None) -> StatsOut:
    """Splash numbers: approved clubs, and free court-slots today from 18:00 that haven't started."""
    now = now or utcnow()
    clubs = [c async for c in C.clubs().find({"status": "approved"})]
    day = local_today()
    data = await load_day([c["_id"] for c in clubs], day)
    free = 0
    for club in clubs:
        m = build_matrix(club, day, data, now=now)
        for j, s in enumerate(m.slots):
            if s.slot.start_min >= TONIGHT_FROM:
                free += sum(1 for row in m.cells if row[j].status == "free")
    return StatsOut(clubsLive=len(clubs), courtsFreeTonight=free)


def _first_name_initial(name: str) -> str:
    """ "Noor Hasan" -> "Noor H." (public review byline, no full surnames)."""
    parts = name.split()
    if len(parts) < 2:
        return parts[0] if parts else "Player"
    return f"{parts[0]} {parts[-1][0]}."


async def reviews(slug: str, viewer: ObjectId | None, cursor: str | None, limit: int = 10) -> ReviewPage:
    club = await get_public_club(slug)
    q: dict[str, Any] = {"clubId": club["_id"], "status": "visible"}
    if cursor:
        try:
            q["_id"] = {"$lt": ObjectId(cursor)}
        except Exception as exc:
            raise AppError("VALIDATION_ERROR", "Bad cursor.", 422) from exc
    rows = [r async for r in C.reviews().find(q).sort("_id", -1).limit(limit + 1)]
    # BR-112: a deleted author's reviews stay, credited to "Former player"
    names = {
        u["_id"]: "Former player" if u.get("status") == "deleted" else _first_name_initial(u["name"])
        async for u in C.users().find({"_id": {"$in": [r["userId"] for r in rows]}}, {"name": 1, "status": 1})
    }
    items = [
        ReviewItem(
            id=str(r["_id"]),
            rating=r["rating"],
            comment=r.get("comment") or "",
            authorName=names.get(r["userId"], "Player"),
            createdAt=iso_z(r["createdAt"]),
            mine=viewer is not None and r["userId"] == viewer,
        )
        for r in rows[:limit]
    ]
    return ReviewPage(
        avg=rating(club),
        count=int(club.get("ratingCount", 0)),
        items=items,
        nextCursor=str(rows[limit - 1]["_id"]) if len(rows) > limit else None,
    )
