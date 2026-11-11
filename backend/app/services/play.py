"""Play tab modules (design update, P-29).

`glance`: free courts per approved club for six 90-minute columns around the chosen time, from the same
availability matrix as the club page. `usual`: the player's most frequent completed game pattern (club, weekday,
start time, crew), shown when it happened at least 3 times, with the next date it can be booked again.
"""

from collections import Counter
from datetime import date, datetime, timedelta
from typing import Any

from bson import ObjectId

from app.core.time import (
    DAYS,
    SLOT_MINUTES,
    fmt_day,
    fmt_hhmm,
    iso_z,
    local_today,
    minutes_since_business_midnight,
    parse_hhmm,
    parse_ymd,
    utcnow,
    weekday_sun0,
)
from app.db import collections as C
from app.models.play import CrewMember, GlanceCell, GlanceOut, GlanceRow, UsualClub, UsualNext, UsualOut
from app.services.avail_rules import match_slot
from app.services.availability import build_matrix, load_day
from app.services.users import initials

COLUMNS = 6
FIRST_COLUMN = 6 * 60  # 06:00
LAST_COLUMN = 23 * 60 + 30  # 23:30
MIN_GAMES = 3
HISTORY_DAYS = 120

Pattern = tuple[ObjectId, int, int, tuple[ObjectId, ...]]  # club, weekday (Sun = 0), start minute, crew ids


def glance_columns(wanted: int) -> list[int]:
    """Six 90-minute steps that include the wanted time and end by 23:30 (evening times give 16:00–23:30)."""
    start = wanted
    while start + (COLUMNS - 1) * SLOT_MINUTES > LAST_COLUMN and start - SLOT_MINUTES >= FIRST_COLUMN:
        start -= SLOT_MINUTES
    return [start + i * SLOT_MINUTES for i in range(COLUMNS)]


async def glance(day: date, time: str, *, now: datetime | None = None) -> GlanceOut:
    now = now or utcnow()
    wanted = parse_hhmm(time)
    columns = glance_columns(wanted)
    clubs = [c async for c in C.clubs().find({"status": "approved"}).sort("name", 1)]
    data = await load_day([c["_id"] for c in clubs], day)
    rows: list[GlanceRow] = []
    for club in clubs:
        if not data.courts.get(club["_id"]):
            continue
        m = build_matrix(club, day, data, now=now)
        starts = [s.slot.start_min for s in m.slots]
        cells: list[GlanceCell] = []
        for col in columns:
            idx = match_slot(starts, col)
            if idx is None:
                cells.append(GlanceCell(start=None, free=None))
                continue
            s = m.slots[idx]
            free = s.free_courts if s.status in ("open", "full") else None
            cells.append(GlanceCell(start=iso_z(s.slot.start), free=free))
        rows.append(GlanceRow(clubId=str(club["_id"]), slug=club["slug"], name=club["name"], cells=cells))
    return GlanceOut(date=day.isoformat(), columns=[fmt_hhmm(c) for c in columns], selected=fmt_hhmm(wanted), rows=rows)


def _crew(b: dict[str, Any], me: ObjectId) -> tuple[tuple[ObjectId, str], ...]:
    """Everyone else who played: the booker and accepted invitees with an account, sorted for grouping."""
    people = {
        p["userId"]: p["name"]
        for p in b.get("players") or []
        if p.get("userId") and p["userId"] != me and p.get("inviteStatus") == "accepted"
    }
    return tuple(sorted(people.items(), key=lambda x: str(x[0])))


async def usual(user_id: ObjectId, *, now: datetime | None = None) -> UsualOut | None:
    now = now or utcnow()
    groups: Counter[Pattern] = Counter()
    latest: dict[Pattern, dict[str, Any]] = {}
    cursor = C.bookings().find(
        {
            "status": "completed",
            "slotStart": {"$gte": now - timedelta(days=HISTORY_DAYS)},
            "players": {"$elemMatch": {"userId": user_id, "inviteStatus": "accepted"}},
        },
        {"clubId": 1, "courtId": 1, "slotStart": 1, "businessDate": 1, "players": 1},
    )
    async for b in cursor:
        crew = _crew(b, user_id)
        if not crew:
            continue
        bdate = parse_ymd(b["businessDate"])
        start_min = minutes_since_business_midnight(bdate, b["slotStart"])
        key: Pattern = (b["clubId"], weekday_sun0(bdate), start_min, tuple(c[0] for c in crew))
        groups[key] += 1
        if key not in latest or b["slotStart"] > latest[key]["slotStart"]:
            latest[key] = {**b, "crew": crew}
    if not groups:
        return None
    # most games first; ties go to the pattern played most recently
    key, games = max(groups.items(), key=lambda kv: (kv[1], latest[kv[0]]["slotStart"]))
    if games < MIN_GAMES:
        return None
    club_id, weekday, minutes, _ = key
    club = await C.clubs().find_one({"_id": club_id, "status": "approved"})
    if not club:
        return None
    last = latest[key]
    members = [CrewMember(userId=str(uid), name=name, initials=initials(name)) for uid, name in last["crew"]]
    return UsualOut(
        club=UsualClub(id=str(club["_id"]), slug=club["slug"], name=club["name"]),
        weekday=DAYS[weekday],
        time=fmt_hhmm(minutes),
        crew=members,
        games=games,
        next=await _next_date(club, weekday, minutes, last["courtId"], user_id, now),
    )


async def _next_date(
    club: dict[str, Any], weekday: int, minutes: int, usual_court: ObjectId, user_id: ObjectId, now: datetime
) -> UsualNext | None:
    """The first of the next 3 matching dates that hasn't started and the player isn't already booked on.
    Picks the usual court when it's free, else the first free court. When every court is taken on all of them,
    the first such date comes back with no court (the button then opens the club page)."""
    day = local_today()
    day += timedelta(days=(weekday - weekday_sun0(day)) % 7)
    fallback: UsualNext | None = None
    for _ in range(3):
        m = build_matrix(club, day, await load_day([club["_id"]], day), now=now, user_id=user_id)
        idx = match_slot([s.slot.start_min for s in m.slots], minutes)
        if idx is not None and m.slots[idx].status in ("open", "full"):
            column = [row[idx] for row in m.cells]
            if not any(c.status == "mine" for c in column):
                free = [i for i, c in enumerate(column) if c.status == "free"]
                pick = next((i for i in free if m.courts[i]["_id"] == usual_court), free[0] if free else None)
                found = UsualNext(
                    date=day.isoformat(),
                    slotStart=iso_z(m.slots[idx].slot.start),
                    label=fmt_day(day),
                    courtNumber=int(m.courts[pick]["number"]) if pick is not None else None,
                )
                if pick is not None:
                    return found
                fallback = fallback or found
        day += timedelta(days=7)
    return fallback
