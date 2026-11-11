"""Play tab modules (design update, P-29): the "at a glance" heatmap and the "Your usual" card."""

from app.models.common import Out


class GlanceCell(Out):
    start: str | None  # the club's slot that matches the column (ISO, UTC); null: no such slot
    free: int | None  # free courts; null: past, closed or no slot


class GlanceRow(Out):
    clubId: str
    slug: str
    name: str
    cells: list[GlanceCell]


class GlanceOut(Out):
    date: str
    columns: list[str]  # HH:MM, Bahrain time
    selected: str
    rows: list[GlanceRow]


class CrewMember(Out):
    userId: str
    name: str
    initials: str


class UsualClub(Out):
    id: str
    slug: str
    name: str


class UsualNext(Out):
    date: str  # business date, YYYY-MM-DD
    slotStart: str
    label: str  # "Tue 18 Nov"
    courtNumber: int | None  # a free court (the usual one if free); null: none free, open the club page


class UsualOut(Out):
    club: UsualClub
    weekday: str  # "Tue"
    time: str  # "19:00"
    crew: list[CrewMember]
    games: int
    next: UsualNext | None
