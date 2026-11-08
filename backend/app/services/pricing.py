"""Slot pricing with time bands (BR-10..BR-13, D5). Pure functions."""

from typing import Any

from app.core.money import fils_from_decimal
from app.core.time import parse_hhmm
from app.services.slots import DaySchedule, Slot, slots_for


def _bands_for_day(bands: list[dict[str, Any]], weekday: int) -> list[tuple[int, int]]:
    """[(from_min, price_fils)] for that weekday, sorted by start."""
    out = [(parse_hhmm(b["from"]), fils_from_decimal(b["price"])) for b in bands if weekday in b["days"]]
    return sorted(out)


def band_price(bands: list[dict[str, Any]], weekday: int, start_min: int) -> int | None:
    """Price of a slot starting `start_min` minutes after business midnight: the band with the latest
    `from` <= start. After-midnight slots (start_min >= 1440) use the last band of the business day."""
    day = _bands_for_day(bands, weekday)
    price = None
    for from_min, fils in day:
        if from_min <= start_min:
            price = fils
    return price


def effective_bands(
    club: dict[str, Any], court: dict[str, Any] | None, schedule: DaySchedule
) -> list[dict[str, Any]]:
    """Special-schedule prices > court override > club bands."""
    if schedule.price_bands:
        return schedule.price_bands
    if court and court.get("priceBands"):
        return list(court["priceBands"])
    return list(club.get("priceBands") or [])


def slot_price(club: dict[str, Any], court: dict[str, Any] | None, schedule: DaySchedule, slot: Slot) -> int:
    from app.core.time import weekday_sun0

    bands = effective_bands(club, court, schedule)
    price = band_price(bands, weekday_sun0(schedule.business_date), slot.start_min)
    if price is None:
        raise ValueError("no price band covers this slot")
    return price


def validate_bands(bands: list[dict[str, Any]], schedules: list[DaySchedule]) -> str | None:
    """Every slot of every given day must have a price (BR-10)."""
    from app.core.time import fmt_hhmm, weekday_sun0

    for sch in schedules:
        for slot in slots_for(sch):
            if band_price(bands, weekday_sun0(sch.business_date), slot.start_min) is None:
                day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][weekday_sun0(sch.business_date)]
                return f"Every slot needs a price: {day} {fmt_hhmm(slot.start_min)} has none"
    return None


def peak_label(bands: list[dict[str, Any]], weekday: int) -> tuple[str, int] | None:
    """BR-11: earliest band priced higher than the first band of that day -> ('20:30', 14000)."""
    from app.core.time import fmt_hhmm

    day = _bands_for_day(bands, weekday)
    if len(day) < 2:
        return None
    base = day[0][1]
    for from_min, fils in day[1:]:
        if fils > base:
            return fmt_hhmm(from_min), fils
    return None
