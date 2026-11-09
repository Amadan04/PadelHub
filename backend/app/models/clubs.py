from app.models.common import Out


class MatchedSlot(Out):
    start: str
    end: str
    freeCourts: int
    hot: bool
    price: str


class OtherClubTime(Out):
    clubId: str
    slug: str
    name: str
    start: str


class Nearest(Out):
    sameClub: str | None = None
    otherClub: OtherClubTime | None = None


class ClubCard(Out):
    id: str
    slug: str
    name: str
    area: str
    governorate: str
    type: str
    rating: float | None
    reviewCount: int
    fromPrice: str
    photo: dict[str, str] | None
    matchedSlot: MatchedSlot
    nearest: Nearest | None
    quickTimes: list[str]


class SearchSummary(Out):
    clubs: int
    freeCourts: int
    time: str
    date: str


class SearchOut(Out):
    summary: SearchSummary
    items: list[ClubCard]


class CourtOut(Out):
    id: str
    number: int
    name: str
    type: str
    surface: str


class ClubDetail(Out):
    id: str
    slug: str
    name: str
    area: str
    governorate: str
    address: str
    type: str
    amenities: list[str]
    photos: list[dict[str, str]]
    hoursLabel: str
    peakLabel: str | None
    rating: float | None
    reviewCount: int
    courts: list[CourtOut]
    status: str
    cancellationDeadlineHours: int
    bookingHorizonDays: int
    fromPrice: str


class SlotOut(Out):
    start: str
    end: str
    label: str
    price: str
    freeCourts: int
    hot: bool
    waiting: int
    status: str


class CellOut(Out):
    status: str
    price: str


class AvailabilityOut(Out):
    clubId: str
    businessDate: str
    closed: bool
    specialLabel: str | None
    peakLabel: str | None
    courts: list[CourtOut]
    slots: list[SlotOut]
    cells: list[list[CellOut]]


class AltSlot(Out):
    clubId: str
    slug: str
    name: str
    courtId: str
    courtNumber: int
    start: str
    price: str


class AlternativesOut(Out):
    sameClub: list[AltSlot]
    otherClubs: list[AltSlot]


class StatsOut(Out):
    clubsLive: int
    courtsFreeTonight: int


class ReviewItem(Out):
    id: str
    rating: int
    comment: str
    authorName: str
    createdAt: str
    mine: bool


class ReviewPage(Out):
    avg: float | None
    count: int
    items: list[ReviewItem]
    nextCursor: str | None
