"""Slot grid (BR-01..BR-06, D4, D4b). Pure functions: no database access.

A club day has opening time, closing time (may be after midnight) and a first slot start. Slots are
90 minutes, back-to-back from the first start; the last slot must end at or before closing.
"""

from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
from typing import Any

from app.core.time import DAY_MINUTES, SLOT_MINUTES, at_minutes, parse_hhmm, parse_ymd, weekday_sun0


@dataclass(frozen=True)
class DaySchedule:
    """Effective schedule for one business date, in minutes after Bahrain midnight of that date."""

    business_date: date
    closed: bool
    open_min: int = 0
    close_min: int = 0
    first_min: int = 0
    label: str | None = None  # special schedule label (e.g. "Ramadan"), None for the weekly schedule
    price_bands: list[dict[str, Any]] | None = field(default=None, compare=False)


@dataclass(frozen=True)
class Slot:
    start: datetime  # UTC
    end: datetime  # UTC
    start_min: int  # minutes after business-date midnight (Bahrain); may be >= 1440 after midnight
    business_date: date


def _hours(entry: dict[str, Any]) -> tuple[int, int, int]:
    open_min = parse_hhmm(entry["open"])
    close_min = parse_hhmm(entry["close"])
    if close_min <= open_min:  # closes after midnight
        close_min += DAY_MINUTES
    first = parse_hhmm(entry.get("firstSlot") or entry["open"])
    if first < open_min:  # first slot after midnight, e.g. open 22:00, first 00:30
        first += DAY_MINUTES
    return open_min, close_min, first


def validate_day_entry(entry: dict[str, Any]) -> str | None:
    """Return an error message for an invalid schedule entry, else None."""
    if entry.get("closed"):
        return None
    for key in ("open", "close"):
        if not entry.get(key):
            return f"{key} is required when the club is open"
    try:
        open_min, close_min, first = _hours(entry)
    except ValueError as exc:
        return str(exc)
    if first >= close_min:
        return "first slot must start before closing"
    if first + SLOT_MINUTES > close_min:
        return "there must be room for at least one 90-minute slot"
    if close_min - open_min > DAY_MINUTES:
        return "a club day can't be longer than 24 hours"
    return None


def effective_schedule(club: dict[str, Any], business_date: date) -> DaySchedule:
    """Weekly schedule for that weekday, overridden by a special schedule covering the date (BR-04)."""
    for sp in club.get("specialSchedules") or []:
        if parse_ymd(sp["fromDate"]) <= business_date <= parse_ymd(sp["toDate"]):
            if sp.get("closed"):
                return DaySchedule(business_date, True, label=sp.get("label"))
            o, c, f = _hours(sp)
            return DaySchedule(business_date, False, o, c, f, sp.get("label"), sp.get("priceBands"))
    wd = weekday_sun0(business_date)
    for entry in club.get("weeklySchedule") or []:
        if entry.get("day") == wd:
            if entry.get("closed"):
                return DaySchedule(business_date, True)
            o, c, f = _hours(entry)
            return DaySchedule(business_date, False, o, c, f)
    return DaySchedule(business_date, True)


def slots_for(schedule: DaySchedule) -> list[Slot]:
    """All slots of the day (BR-03), ignoring bookings, blocks and the current time."""
    if schedule.closed:
        return []
    out: list[Slot] = []
    m = schedule.first_min
    while m + SLOT_MINUTES <= schedule.close_min:
        start = at_minutes(schedule.business_date, m)
        out.append(Slot(start, start + timedelta(minutes=SLOT_MINUTES), m, schedule.business_date))
        m += SLOT_MINUTES
    return out


def club_slots(club: dict[str, Any], business_date: date) -> list[Slot]:
    return slots_for(effective_schedule(club, business_date))


def find_slot(club: dict[str, Any], start: datetime) -> Slot | None:
    """Locate the grid slot that starts exactly at `start` (UTC), checking the two business dates it
    could belong to (the local date, or the previous one for after-midnight slots)."""
    local_date = (start + timedelta(hours=3)).date()
    for d in (local_date, local_date - timedelta(days=1)):
        for slot in club_slots(club, d):
            if slot.start == start:
                return slot
    return None


def describe_day(schedule: DaySchedule) -> str:
    """'6 slots: 16:00, 17:30, ...' preview used by the settings screen."""
    from app.core.time import fmt_hhmm

    slots = slots_for(schedule)
    if not slots:
        return "Closed"
    times = ", ".join(fmt_hhmm(s.start_min) for s in slots)
    return f"{len(slots)} slot{'s' if len(slots) != 1 else ''}: {times}"
