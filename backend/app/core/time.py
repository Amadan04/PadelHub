"""Time helpers. Everything is stored in UTC; Bahrain (UTC+3, no DST) is used only to build the slot grid
and for display text (spec/00-decisions.md T10, D4b)."""

from datetime import UTC, date, datetime, time, timedelta, timezone

BAHRAIN = timezone(timedelta(hours=3), "Asia/Bahrain")
SLOT_MINUTES = 90
DAY_MINUTES = 24 * 60


def utcnow() -> datetime:
    return datetime.now(UTC)


def parse_hhmm(value: str) -> int:
    """'16:30' -> 990 minutes after midnight."""
    h, m = value.split(":")
    hours, minutes = int(h), int(m)
    if not (0 <= hours < 24 and 0 <= minutes < 60):
        raise ValueError(f"invalid time {value!r}")
    return hours * 60 + minutes


def fmt_hhmm(minutes: int) -> str:
    minutes %= DAY_MINUTES
    return f"{minutes // 60:02d}:{minutes % 60:02d}"


def weekday_sun0(d: date) -> int:
    """0 = Sunday ... 6 = Saturday (Bahrain week convention used in schedules)."""
    return d.isoweekday() % 7


def parse_ymd(value: str) -> date:
    return date.fromisoformat(value)


def local_midnight_utc(business_date: date) -> datetime:
    """UTC instant of 00:00 Bahrain time on that date."""
    return datetime.combine(business_date, time(0, 0), tzinfo=BAHRAIN).astimezone(UTC)


def at_minutes(business_date: date, minutes: int) -> datetime:
    """UTC instant for `minutes` after Bahrain midnight of the business date (may exceed 24h)."""
    return local_midnight_utc(business_date) + timedelta(minutes=minutes)


def to_local(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=UTC)
    return dt.astimezone(BAHRAIN)


def local_today() -> date:
    return utcnow().astimezone(BAHRAIN).date()


def minutes_since_business_midnight(business_date: date, instant: datetime) -> int:
    return int((instant - local_midnight_utc(business_date)).total_seconds() // 60)


def iso_z(dt: datetime) -> str:
    """ISO 8601 UTC with a Z suffix, seconds precision."""
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=UTC)
    return dt.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


def ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=UTC)
    return dt.astimezone(UTC)


DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def fmt_day(d: date) -> str:
    """'Thu 12 Nov'"""
    return f"{DAYS[weekday_sun0(d)]} {d.day} {MONTHS[d.month - 1]}"


def fmt_when(start: datetime, business_date: date | None = None) -> str:
    """'Thu 12 Nov, 19:00' in Bahrain time (the business date for after-midnight slots)."""
    local = to_local(start)
    return f"{fmt_day(business_date or local.date())}, {local:%H:%M}"


def fmt_range(start: datetime, end: datetime) -> str:
    """'19:00–20:30' in Bahrain time."""
    return f"{to_local(start):%H:%M}–{to_local(end):%H:%M}"
