from datetime import datetime
from typing import Literal

from pydantic import EmailStr, Field, model_validator

from app.models.auth import Governorate
from app.models.common import HHMM, YMD, In, Money, Phone


class DayIn(In):
    day: int = Field(ge=0, le=6)
    closed: bool
    open: HHMM | None = None
    close: HHMM | None = None
    firstSlot: HHMM | None = None


class BandIn(In):
    days: list[int] = Field(min_length=1, max_length=7)
    from_: HHMM = Field(alias="from")
    price: Money

    @model_validator(mode="after")
    def _days(self) -> "BandIn":
        if any(d < 0 or d > 6 for d in self.days) or len(set(self.days)) != len(self.days):
            raise ValueError("Days are 0 (Sun) to 6 (Sat), each once.")
        return self


class ScheduleIn(In):
    version: int
    weeklySchedule: list[DayIn] = Field(min_length=7, max_length=7)
    cancelConflicts: bool = False

    @model_validator(mode="after")
    def _all_days(self) -> "ScheduleIn":
        if sorted(d.day for d in self.weeklySchedule) != list(range(7)):
            raise ValueError("Give exactly one entry per weekday.")
        return self


class PricingIn(In):
    version: int
    priceBands: list[BandIn] = Field(min_length=1, max_length=30)


class SpecialIn(In):
    label: str = Field(min_length=1, max_length=60)
    fromDate: YMD
    toDate: YMD
    closed: bool = False
    open: HHMM | None = None
    close: HHMM | None = None
    firstSlot: HHMM | None = None
    priceBands: list[BandIn] | None = None
    version: int
    cancelConflicts: bool = False

    @model_validator(mode="after")
    def _range(self) -> "SpecialIn":
        if self.toDate < self.fromDate:
            raise ValueError("The end date must be on or after the start date.")
        return self


class PhotoIn(In):
    url: str = Field(pattern=r"^https://", max_length=500)
    alt: str = Field(max_length=140)


class ClubPatchIn(In):
    version: int
    name: str | None = Field(default=None, min_length=2, max_length=80)
    governorate: Governorate | None = None
    area: str | None = Field(default=None, min_length=1, max_length=60)
    address: str | None = Field(default=None, min_length=1, max_length=200)
    contactPhone: Phone | None = None
    contactEmail: EmailStr | None = None
    crNumber: str | None = Field(default=None, min_length=1, max_length=40)
    amenities: list[str] | None = Field(default=None, max_length=12)
    photos: list[PhotoIn] | None = Field(default=None, max_length=8)
    cancellationDeadlineHours: int | None = Field(default=None, ge=0, le=48)
    bookingHorizonDays: int | None = Field(default=None, ge=1, le=60)


class CourtIn(In):
    name: str = Field(min_length=1, max_length=40)
    type: Literal["indoor", "outdoor"]
    surface: str = Field(min_length=1, max_length=60)


class CourtPatchIn(In):
    version: int
    name: str | None = Field(default=None, min_length=1, max_length=40)
    type: Literal["indoor", "outdoor"] | None = None
    surface: str | None = Field(default=None, min_length=1, max_length=60)
    isActive: bool | None = None
    priceBands: list[BandIn] | None = None
    clearPriceBands: bool = False
    cancelConflicts: bool = False


class BlockIn(In):
    from_: datetime = Field(alias="from")
    to: datetime
    reason: str = Field(min_length=1, max_length=200)
    cancelAffected: bool = False

    @model_validator(mode="after")
    def _order(self) -> "BlockIn":
        if self.from_.tzinfo is None or self.to.tzinfo is None:
            raise ValueError("Times must be in UTC.")
        if self.to <= self.from_:
            raise ValueError("The block must end after it starts.")
        return self


class WalkInPerson(In):
    name: str = Field(min_length=2, max_length=60)
    phone: Phone | None = None


class WalkInIn(In):
    courtId: str = Field(pattern=r"^[0-9a-f]{24}$")
    slotStart: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|\+00:00)$")
    walkIn: WalkInPerson
    source: Literal["walk_in", "phone"] = "walk_in"


class StatusIn(In):
    action: Literal["check_in", "complete", "no_show", "undo"]


class ClubCancelIn(In):
    reason: str = Field(min_length=2, max_length=200)
