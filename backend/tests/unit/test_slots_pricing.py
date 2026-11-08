from datetime import UTC, date, datetime

import pytest

from app.core.money import to_d128
from app.core.time import fmt_hhmm, weekday_sun0
from app.services.pricing import band_price, peak_label, slot_price, validate_bands
from app.services.slots import (
    club_slots,
    describe_day,
    effective_schedule,
    find_slot,
    slots_for,
    validate_day_entry,
)

THU = date(2026, 11, 12)  # a Thursday


def week(open_: str = "07:00", close: str = "01:00", first: str = "16:00") -> list[dict[str, object]]:
    return [{"day": d, "closed": False, "open": open_, "close": close, "firstSlot": first} for d in range(7)]


SAAR = {
    "weeklySchedule": week(),
    "specialSchedules": [],
    "priceBands": [
        {"days": list(range(7)), "from": "07:00", "price": to_d128(12000)},
        {"days": list(range(7)), "from": "20:30", "price": to_d128(14000)},
    ],
}


def test_weekday_sunday_zero() -> None:
    assert weekday_sun0(date(2026, 11, 8)) == 0  # Sunday
    assert weekday_sun0(date(2026, 11, 14)) == 6  # Saturday


def test_grid_crosses_midnight() -> None:
    slots = club_slots(SAAR, THU)
    assert [fmt_hhmm(s.start_min) for s in slots] == ["16:00", "17:30", "19:00", "20:30", "22:00", "23:30"]
    last = slots[-1]
    # 23:30 Bahrain = 20:30 UTC on the same date; ends 01:00 Bahrain next day = 22:00 UTC
    assert last.start == datetime(2026, 11, 12, 20, 30, tzinfo=UTC)
    assert last.end == datetime(2026, 11, 12, 22, 0, tzinfo=UTC)
    assert last.business_date == THU


def test_first_slot_defaults_to_open_and_last_slot_must_fit() -> None:
    club = {
        "weeklySchedule": [{"day": weekday_sun0(THU), "closed": False, "open": "08:00", "close": "12:00"}]
    }
    assert [fmt_hhmm(s.start_min) for s in club_slots(club, THU)] == ["08:00", "09:30"]


def test_closed_day_and_missing_day() -> None:
    club = {"weeklySchedule": [{"day": weekday_sun0(THU), "closed": True}]}
    assert club_slots(club, THU) == []
    assert club_slots({"weeklySchedule": []}, THU) == []


def test_special_schedule_overrides_weekly() -> None:
    club = dict(SAAR)
    club["specialSchedules"] = [
        {
            "label": "Ramadan",
            "fromDate": "2026-11-10",
            "toDate": "2026-11-20",
            "closed": False,
            "open": "20:00",
            "close": "02:00",
            "firstSlot": "20:00",
        }
    ]
    sch = effective_schedule(club, THU)
    assert sch.label == "Ramadan"
    assert describe_day(sch) == "4 slots: 20:00, 21:30, 23:00, 00:30"
    assert describe_day(effective_schedule(club, date(2026, 11, 21))).startswith("6 slots: 16:00")


def test_special_closed_day() -> None:
    club = dict(SAAR)
    club["specialSchedules"] = [
        {"label": "Eid", "fromDate": "2026-11-12", "toDate": "2026-11-12", "closed": True}
    ]
    assert slots_for(effective_schedule(club, THU)) == []


def test_find_slot_after_midnight_belongs_to_previous_business_day() -> None:
    club = {"weeklySchedule": week("20:00", "03:00", "20:00")}
    # 00:30 Bahrain on Friday 13 = 21:30 UTC Thursday 12
    slot = find_slot(club, datetime(2026, 11, 12, 21, 30, tzinfo=UTC))
    assert slot is not None
    assert slot.business_date == THU
    assert fmt_hhmm(slot.start_min) == "00:30"
    assert find_slot(club, datetime(2026, 11, 12, 21, 31, tzinfo=UTC)) is None


@pytest.mark.parametrize(
    ("entry", "error"),
    [
        ({"closed": True}, None),
        ({"closed": False, "open": "07:00", "close": "01:00", "firstSlot": "16:00"}, None),
        ({"closed": False, "open": "07:00"}, "close is required when the club is open"),
        (
            {"closed": False, "open": "10:00", "close": "11:00"},
            "there must be room for at least one 90-minute slot",
        ),
        ({"closed": False, "open": "10:00", "close": "25:00"}, "invalid time '25:00'"),
    ],
)
def test_validate_day_entry(entry: dict[str, object], error: str | None) -> None:
    assert validate_day_entry(entry) == error


def test_band_price_and_peak() -> None:
    bands = SAAR["priceBands"]
    assert isinstance(bands, list)
    assert band_price(bands, 4, 16 * 60) == 12000
    assert band_price(bands, 4, 20 * 60 + 30) == 14000
    assert band_price(bands, 4, 23 * 60 + 30) == 14000
    assert band_price(bands, 4, 6 * 60) is None
    assert peak_label(bands, 4) == ("20:30", 14000)
    assert peak_label([bands[0]], 4) is None


def test_slot_price_uses_court_override_then_special() -> None:
    sch = effective_schedule(SAAR, THU)
    slot = slots_for(sch)[0]
    assert slot_price(SAAR, None, sch, slot) == 12000
    court = {"priceBands": [{"days": list(range(7)), "from": "00:00", "price": to_d128(9500)}]}
    assert slot_price(SAAR, court, sch, slot) == 9500


def test_validate_bands_reports_gap() -> None:
    sch = effective_schedule(SAAR, THU)
    weekend_only = [{"days": [5, 6], "from": "07:00", "price": to_d128(12000)}]
    assert validate_bands(weekend_only, [sch]) == "Every slot needs a price: Thu 16:00 has none"
    assert validate_bands(SAAR["priceBands"], [sch]) is None  # type: ignore[arg-type]
