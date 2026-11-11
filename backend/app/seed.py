"""Seed v2 (D13): a deterministic demo dataset built from the design's clubs, people and prices.

Everything is placed relative to "today" in Bahrain, so the demo always shows live data: the design's five
approved clubs (Seef mostly full 19:00–22:00), two pending clubs, players, one manager per club, the admin,
about 150 bookings over the past four weeks and the next seven days with a consistent payments ledger, the
demo player's upcoming Juffair game PH-3XR8 and four past weekly games with the same crew (Your usual), a
pending invite from Ali at Riffa, a completed Amwaj game to review, Seef waitlist entries, reviews (one reported
at Juffair) and audit entries.

The same seed always produces the same documents for the same day (fixed RNG, no `secrets`).
"""

import random
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from typing import Any

from bson import ObjectId

from app.core.money import to_d128
from app.core.security import hash_password
from app.core.time import at_minutes, fmt_when, local_today, parse_hhmm, utcnow
from app.db import collections as C
from app.db.client import get_db
from app.db.schema import apply_schema
from app.services.splits import equal_split

DEMO_PASSWORD = "PadelHub2026"  # noqa: S105 - seed only; documented in the README. Production seeds pass --password.
EVENING = ["16:00", "17:30", "19:00", "20:30", "22:00", "23:30"]
CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"


@dataclass(frozen=True)
class ClubSpec:
    key: str
    name: str
    area: str
    gov: str
    kind: str
    courts: int
    base: int
    peak: int
    amenities: tuple[str, ...]
    open: str
    close: str
    first: str
    rating: tuple[int, ...]  # star ratings of the seeded reviews
    manager: tuple[str, str]
    full_evening: bool = False


CLUBS = [
    ClubSpec(
        "saar",
        "Saar Padel Club",
        "Saar",
        "Northern",
        "indoor",
        4,
        12000,
        14000,
        ("Café", "Showers", "Racket hire", "Parking"),
        "07:00",
        "01:00",
        "07:00",
        (5, 5, 5, 5, 4, 5, 5, 4, 5, 5),
        ("Mariam Juma", "mariam@saarpadel.bh"),
    ),
    ClubSpec(
        "juffair",
        "Juffair Smash Arena",
        "Juffair",
        "Capital",
        "indoor",
        3,
        10500,
        12500,
        ("Pro shop", "Showers", "Coaching"),
        "08:00",
        "01:00",
        "08:30",
        (5, 4, 5, 4, 5),
        ("Abbas Hasan", "abbas@juffairsmash.bh"),
    ),
    ClubSpec(
        "amwaj",
        "Amwaj Beach Padel",
        "Amwaj Islands",
        "Muharraq",
        "outdoor",
        2,
        9000,
        11000,
        ("Sea view", "Juice bar", "Parking"),
        "15:00",
        "01:00",
        "16:00",
        (5, 5, 4),
        ("Reem Khalil", "reem@amwajpadel.bh"),
    ),
    ClubSpec(
        "riffa",
        "Riffa Rally House",
        "Riffa",
        "Southern",
        "indoor",
        3,
        9500,
        11500,
        ("Café", "Lockers"),
        "09:00",
        "00:00",
        "10:00",
        (5, 4, 5, 4),
        ("Jassim Mohamed", "jassim@riffarally.bh"),
    ),
    ClubSpec(
        "seef",
        "Seef Glass Courts",
        "Seef",
        "Capital",
        "indoor",
        2,
        11000,
        13000,
        ("Mall parking", "Showers"),
        "10:00",
        "01:00",
        "10:00",
        (5, 4, 4, 5, 4),
        ("Dana Isa", "dana@seefglass.bh"),
        full_evening=True,
    ),
]
PENDING = [
    ("sitra", "Sitra Padel Yard", "Sitra", "Capital", 3, ("Jaffar Ebrahim", "jaffar@sitrapadel.bh"), 0),
    ("hamad", "Hamad Town Courts", "Hamad Town", "Northern", 2, ("Latifa Saleh", "latifa@hamadcourts.bh"), 1),
]
PLAYERS = [
    ("hussain", "Hussain Humood", "hussain@padelhub.bh"),
    ("ali", "Ali Hasan", "ali@padelhub.bh"),
    ("fatima", "Fatima Al-Sayed", "fatima@padelhub.bh"),
    ("yousif", "Yousif Jaber", "yousif@padelhub.bh"),
    ("maryam", "Maryam Nasser", "maryam@padelhub.bh"),
    ("khalid", "Khalid Ahmed", "khalid.a@gmail.com"),
    ("noor", "Noor Hasan", "noor@padelhub.bh"),
    ("sayed", "Sayed Mahmood", "sayed@padelhub.bh"),
    ("ahmed", "Ahmed Kamal", "ahmed.k@padelhub.bh"),
    ("sara", "Sara Mansoor", "sara.m@padelhub.bh"),
    ("huda", "Huda Rashid", "huda.r@padelhub.bh"),
    ("omar", "Omar Salman", "omar.s@padelhub.bh"),
    ("mohamed", "Mohamed Buali", "mohamed.b@padelhub.bh"),
    ("reemt", "Reem Taher", "reem.t@padelhub.bh"),
]
ADMIN = ("ziyad", "Ziyad Alhajri", "ziyad@padelhub.bh")
# The design's Today grid at Saar: (court index, evening slot index) -> (booker key, party size, status hint)
SAAR_TODAY = {
    (0, 0): ("ahmed", 4, "done"),
    (1, 0): ("sara", 2, "done"),
    (0, 1): ("khalid", 4, "noshow"),
    (2, 1): ("noor", 4, "in"),
    (1, 2): ("walkin:Jassim", 1, "in"),
    (3, 2): ("huda", 4, "booked"),
    (0, 3): ("ali", 4, "booked"),
    (2, 3): ("omar", 3, "booked"),
    (1, 4): ("fatima", 4, "booked"),
    (3, 4): ("mohamed", 4, "booked"),
    (2, 5): ("reemt", 2, "booked"),
}
REVIEW_TEXTS = [
    "Lights are perfect for late games and the glass is spotless. Booked at midnight, played at 22:00.",
    "Great courts, karak at the café is a must. Parking gets busy on weekends.",
    "Friendly staff and the booking just worked. We'll be back.",
    "Good surface, a bit warm before sunset but fine after 19:00.",
    "",
]


def _local_dt(d: date, hhmm: str) -> datetime:
    """UTC instant for an HH:MM on business date d (after-midnight times belong to the previous day)."""
    m = parse_hhmm(hhmm)
    return at_minutes(d, m + (1440 if m < 6 * 60 else 0))


class Seeder:
    def __init__(self, password: str, today: date | None = None, now: datetime | None = None) -> None:
        self.rng = random.Random(20261110)  # noqa: S311 - deterministic demo data, not security
        self.today = today or local_today()
        self.now = now or utcnow()
        self.pw_hash = hash_password(password)
        self.users: dict[str, dict[str, Any]] = {}
        self.clubs: dict[str, dict[str, Any]] = {}
        self.courts: dict[str, list[dict[str, Any]]] = {}
        self.bookings: list[dict[str, Any]] = []
        self.payments: list[dict[str, Any]] = []
        self.notifications: list[dict[str, Any]] = []
        self.reviews: list[dict[str, Any]] = []
        self.waitlist: list[dict[str, Any]] = []
        self.audit: list[dict[str, Any]] = []
        self.taken: set[tuple[ObjectId, datetime]] = set()
        self.codes: set[str] = {"PH-3XR8"}
        self.oid_n = 0

    # ---------------------------------------------------------------------------------------- helpers
    def oid(self) -> ObjectId:
        """Deterministic ObjectIds: fixed timestamp prefix + counter."""
        self.oid_n += 1
        return ObjectId(f"6700000000000000{self.oid_n:08x}")

    def code(self) -> str:
        while True:
            c = "PH-" + "".join(self.rng.choice(CODE_ALPHABET) for _ in range(4))
            if c not in self.codes:
                self.codes.add(c)
                return c

    def user(self, key: str, name: str, email: str, role: str, n: int, club_id: ObjectId | None = None) -> None:
        self.users[key] = {
            "_id": self.oid(),
            "name": name,
            "username": email.split("@")[0].replace("-", "."),
            "email": email,
            "emailVerified": True,
            "phone": f"+9733{6000000 + n * 1111:07d}",
            "passwordHash": self.pw_hash,
            "role": role,
            "clubId": club_id,
            "status": "active",
            "failedLogins": 0,
            "lockUntil": None,
            "tokenVersion": 0,
            "prefs": {"emailNotifications": True, "reduceMotion": None},
            "createdAt": self.now - timedelta(days=60 - n),
            "updatedAt": None,
        }

    # ---------------------------------------------------------------------------------------- people + clubs
    def people_and_clubs(self) -> None:
        for n, (key, name, email) in enumerate(PLAYERS):
            self.user(key, name, email, "player", n)
        self.user(ADMIN[0], ADMIN[1], ADMIN[2], "admin", 40)
        for n, spec in enumerate(CLUBS):
            club_id = self.oid()
            mkey = f"mgr_{spec.key}"
            self.user(mkey, spec.manager[0], spec.manager[1], "club_manager", 20 + n, club_id)
            self.clubs[spec.key] = self.club_doc(
                club_id, spec.key, spec.name, spec.area, spec.gov, n, "approved", [self.users[mkey]["_id"]], spec
            )
            self.courts[spec.key] = [self.court_doc(club_id, i, spec.kind) for i in range(spec.courts)]
        for n, (key, name, area, gov, courts, mgr, days_ago) in enumerate(PENDING):
            club_id = self.oid()
            mkey = f"mgr_{key}"
            self.user(mkey, mgr[0], mgr[1], "club_manager", 30 + n, club_id)
            doc = self.club_doc(club_id, key, name, area, gov, 10 + n, "pending", [self.users[mkey]["_id"]], None)
            doc["createdAt"] = self.now - timedelta(days=days_ago, hours=2)
            self.clubs[key] = doc
            self.courts[key] = [self.court_doc(club_id, i, "indoor") for i in range(courts)]

    def club_doc(
        self,
        club_id: ObjectId,
        key: str,
        name: str,
        area: str,
        gov: str,
        n: int,
        status: str,
        managers: list[ObjectId],
        spec: ClubSpec | None,
    ) -> dict[str, Any]:
        open_, close, first = (spec.open, spec.close, spec.first) if spec else ("08:00", "23:30", "08:00")
        base, peak = (spec.base, spec.peak) if spec else (10000, 10000)
        bands = [{"days": list(range(7)), "from": "00:00", "price": to_d128(base)}]
        if peak != base:
            bands.append({"days": list(range(7)), "from": "20:30", "price": to_d128(peak)})
        ratings = spec.rating if spec else ()
        return {
            "_id": club_id,
            "name": name,
            "slug": name.lower().replace(" ", "-"),
            "governorate": gov,
            "area": area,
            "address": f"Building {100 + n * 7}, Road {2000 + n * 13}, {area}",
            "location": None,
            "contact": {"phone": f"+9731770{n:04d}", "email": f"hello@{key}padel.bh"},
            "crNumber": f"{150000 + n * 1013}-1",
            "amenities": list(spec.amenities) if spec else ["Parking"],
            "photos": [],
            "weeklySchedule": [
                {"day": d, "closed": False, "open": open_, "close": close, "firstSlot": first} for d in range(7)
            ],
            "specialSchedules": [],
            "priceBands": bands,
            "cancellationDeadlineHours": 6,
            "bookingHorizonDays": 14,
            "status": status,
            "rejection": None,
            "ratingSum": sum(ratings),
            "ratingCount": len(ratings),
            "managerIds": managers,
            "version": 1,
            "createdAt": self.now - timedelta(days=90 - n),
            "updatedAt": None,
            "approvedAt": self.now - timedelta(days=80 - n) if status == "approved" else None,
        }

    def court_doc(self, club_id: ObjectId, i: int, kind: str) -> dict[str, Any]:
        return {
            "_id": self.oid(),
            "clubId": club_id,
            "name": f"Court {i + 1}",
            "number": i + 1,
            "type": kind,
            "surface": "Panoramic glass" if kind == "indoor" else "Sand-filled turf",
            "priceBands": None,
            "blocks": [],
            "isActive": True,
            "version": 1,
            "createdAt": self.now - timedelta(days=80),
            "updatedAt": None,
        }

    # ---------------------------------------------------------------------------------------- bookings
    def price(self, key: str, hhmm: str) -> int:
        spec = next(s for s in CLUBS if s.key == key)
        return spec.peak if parse_hhmm(hhmm) >= parse_hhmm("20:30") or parse_hhmm(hhmm) < 360 else spec.base

    def book(
        self,
        club_key: str,
        court_i: int,
        day: date,
        hhmm: str,
        booker: str | None,
        others: list[str],
        *,
        mode: str = "at_club",
        status: str | None = None,
        code: str | None = None,
        pending: tuple[str, ...] = (),
        paid: tuple[str, ...] | None = None,
        walk_in: str | None = None,
        checked_in: bool = False,
    ) -> dict[str, Any] | None:
        club, court = self.clubs[club_key], self.courts[club_key][court_i]
        start = _local_dt(day, hhmm)
        if (court["_id"], start) in self.taken:
            return None
        end = start + timedelta(minutes=90)
        price = self.price(club_key, hhmm)
        if status is None:
            status = "completed" if end <= self.now else "confirmed"
        names = ([booker] if booker else []) + others
        shares = equal_split(price, max(1, len(names)))
        players: list[dict[str, Any]] = []
        if walk_in:
            players.append(self.player(None, walk_in, "booker", "accepted", price))
        for i, key in enumerate(names):
            u = self.users[key]
            role = "booker" if i == 0 else "invitee"
            state = "pending" if key in pending else "accepted"
            players.append(self.player(u["_id"], u["name"], role, state, shares[i]))
        mgr = self.users[f"mgr_{club_key}"]["_id"]
        b: dict[str, Any] = {
            "_id": self.oid(),
            "code": code or self.code(),
            "clubId": club["_id"],
            "courtId": court["_id"],
            "slotStart": start,
            "slotEnd": end,
            "businessDate": day.isoformat(),
            "status": status,
            "checkedInAt": (start + timedelta(minutes=5)) if (checked_in or status == "completed") else None,
            "price": to_d128(price),
            "payMode": mode,
            "bookerId": self.users[booker]["_id"] if booker else None,
            "players": players,
            "walkIn": {"name": walk_in, "phone": None} if walk_in else None,
            "source": "walk_in" if walk_in else "app",
            "cancelledAt": None,
            "cancelledBy": None,
            "cancelledByRole": None,
            "lateCancellation": None,
            "cancelReason": None,
            "reminderSentAt": None,
            "reviewPromptSentAt": None,
            "statusChangedAt": end if status in ("completed", "no_show") else None,
            "createdAt": min(self.now, start) - timedelta(days=2, hours=self.rng.randint(1, 30)),
            "updatedAt": None,
        }
        if status == "no_show":
            b["checkedInAt"] = None
        booker_card = mode in ("full_card", "share_card")
        if mode == "full_card":
            for p in players[1:]:
                p["coveredByBooker"] = True
            self.charge(b, 0, price, [(0, price)])
        elif mode == "share_card":
            payers = paid if paid is not None else tuple(names)
            for i, key in enumerate(names):
                if key in payers and players[i]["inviteStatus"] == "accepted":
                    self.charge(b, i, players[i]["shareFils"], [(i, players[i]["shareFils"])])
        if status == "completed" and not booker_card:  # paid at the club, marked by the manager
            for i, p in enumerate(players):
                self.cash(b, i, p["shareFils"], mgr)
        if status == "cancelled":
            b |= {
                "cancelledAt": start - timedelta(days=1),
                "cancelledBy": b["bookerId"],
                "cancelledByRole": "player",
                "lateCancellation": False,
            }
            for pay in [p for p in self.payments if p["bookingId"] == b["_id"]]:
                self.refund(b, pay)
        else:
            self.taken.add((court["_id"], start))
        self.bookings.append(b)
        return b

    def player(self, uid: ObjectId | None, name: str, role: str, state: str, share: int) -> dict[str, Any]:
        return {
            "userId": uid,
            "email": None,
            "name": name,
            "role": role,
            "inviteStatus": state,
            "shareFils": share,
            "paidFils": 0,
            "cashFils": 0,
            "coveredByBooker": False,
            "invitationId": self.oid() if role == "invitee" else None,
            "respondedAt": None if state == "pending" else self.now - timedelta(days=1),
        }

    def charge(self, b: dict[str, Any], idx: int, amount: int, alloc: list[tuple[int, int]]) -> None:
        for i, a in alloc:
            b["players"][i]["paidFils"] += a
        p = b["players"][idx]
        self.payments.append(
            {
                "_id": self.oid(),
                "bookingId": b["_id"],
                "clubId": b["clubId"],
                "payerId": p["userId"],
                "playerIndex": idx,
                "type": "charge",
                "amount": to_d128(amount),
                "method": "card",
                "card": {"brand": "visa", "last4": "4242"},
                "gatewayRef": f"sim_{self.oid_n:08x}",
                "refundOf": None,
                "allocations": [{"playerIndex": i, "amount": a} for i, a in alloc],
                "createdBy": p["userId"],
                "createdAt": b["createdAt"],
            }
        )

    def cash(self, b: dict[str, Any], idx: int, amount: int, manager: ObjectId) -> None:
        p = b["players"][idx]
        if amount <= 0 or p["inviteStatus"] != "accepted":
            return
        p["paidFils"] += amount
        p["cashFils"] += amount
        self.payments.append(
            {
                "_id": self.oid(),
                "bookingId": b["_id"],
                "clubId": b["clubId"],
                "payerId": p["userId"],
                "playerIndex": idx,
                "type": "cash",
                "amount": to_d128(amount),
                "method": "cash",
                "card": None,
                "gatewayRef": None,
                "refundOf": None,
                "allocations": [{"playerIndex": idx, "amount": amount}],
                "createdBy": manager,
                "createdAt": b["slotStart"] + timedelta(minutes=10),
            }
        )

    def refund(self, b: dict[str, Any], pay: dict[str, Any]) -> None:
        for a in pay["allocations"]:
            b["players"][a["playerIndex"]]["paidFils"] -= a["amount"]
        self.payments.append(
            {
                **pay,
                "_id": self.oid(),
                "type": "refund",
                "refundOf": pay["_id"],
                "gatewayRef": f"sim_r{self.oid_n:07x}",
                "createdAt": b["cancelledAt"],
            }
        )

    def notify(
        self,
        user: str,
        type_: str,
        title: str,
        body: str,
        data: dict[str, Any],
        ago: timedelta,
        read: bool = False,
        action: str | None = None,
    ) -> None:
        self.notifications.append(
            {
                "_id": self.oid(),
                "userId": self.users[user]["_id"],
                "type": type_,
                "title": title,
                "body": body,
                "data": data,
                "actionState": action,
                "read": read,
                "emailStatus": "sent",
                "createdAt": self.now - ago,
            }
        )

    # ---------------------------------------------------------------------------------------- story
    def story(self) -> None:
        """The demo player's screens: PH-3XR8 at Juffair, Ali's invite at Riffa, an Amwaj game to review."""
        now_local_min = (self.now + timedelta(hours=3)).hour * 60 + (self.now + timedelta(hours=3)).minute
        game_day = self.today if now_local_min < parse_hhmm("17:00") else self.today + timedelta(days=1)
        b = self.book(
            "juffair",
            1,
            game_day,
            "19:00",
            "hussain",
            ["ali", "maryam", "yousif"],
            mode="share_card",
            code="PH-3XR8",
            paid=("hussain", "maryam"),
        )
        assert b is not None
        label = f"Juffair Smash Arena · Court 2 · {fmt_when(b['slotStart'], game_day)}"
        self.notify(
            "hussain",
            "booking_confirmed",
            "Booking confirmed",
            f"{label} · PH-3XR8",
            {"bookingId": b["_id"], "path": "/b/PH-3XR8"},
            timedelta(hours=2),
        )
        for i, key in enumerate(["ali", "maryam", "yousif"], start=1):
            self.notify(
                key,
                "invite_received",
                "Hussain invited you to play",
                f"{label} · your share BHD 2.625",
                {
                    "bookingId": b["_id"],
                    "playerIndex": i,
                    "invitationId": b["players"][i]["invitationId"],
                    "path": "/alerts",
                },
                timedelta(hours=2),
                read=True,
                action="accepted",
            )

        riffa_day = self.today + timedelta(days=2)
        r = self.book(
            "riffa",
            0,
            riffa_day,
            "19:00",
            "ali",
            ["hussain", "fatima", "sayed"],
            mode="share_card",
            pending=("hussain",),
            paid=("ali", "fatima"),
        )
        assert r is not None
        self.notify(
            "hussain",
            "invite_received",
            "Ali invited you to play",
            f"Riffa Rally House · Court 1 · {fmt_when(r['slotStart'], riffa_day)} · your share BHD 2.375",
            {
                "bookingId": r["_id"],
                "playerIndex": 1,
                "invitationId": r["players"][1]["invitationId"],
                "path": "/alerts",
            },
            timedelta(minutes=12),
            action="pending",
        )

        # "Your usual" on Play (P-29): the same crew at Juffair, same weekday and time, for the past 4 weeks
        for weeks in range(1, 5):
            self.book(
                "juffair", 1, game_day - timedelta(days=7 * weeks), "19:00", "hussain", ["ali", "maryam", "yousif"]
            )

        amwaj_day = self.today - timedelta(days=4)
        a = self.book("amwaj", 0, amwaj_day, "17:30", "hussain", ["ali", "noor", "sayed"], mode="full_card")
        assert a is not None
        a["reviewPromptSentAt"] = a["slotEnd"] + timedelta(hours=2)
        self.notify(
            "hussain",
            "review_prompt",
            "How was Amwaj?",
            f"Rate your game from {fmt_when(a['slotStart'], amwaj_day).split(',')[0]}. It takes ten seconds.",
            {"bookingId": a["_id"], "clubSlug": "amwaj-beach-padel", "path": f"/b/{a['code']}"},
            timedelta(days=3),
            read=True,
        )

    def saar_today(self) -> None:
        others_pool = ["fatima", "yousif", "maryam", "noor", "sayed", "sara", "huda", "omar", "ahmed", "reemt"]
        for (c, ti), (who, size, hint) in SAAR_TODAY.items():
            hhmm = EVENING[ti]
            start = _local_dt(self.today, hhmm)
            past = start + timedelta(minutes=90) <= self.now
            started = start <= self.now
            if who.startswith("walkin:"):
                self.book(
                    "saar",
                    c,
                    self.today,
                    hhmm,
                    None,
                    [],
                    walk_in=who.split(":")[1],
                    status="completed" if past else None,
                    checked_in=started,
                )
                continue
            others = [k for k in others_pool if k != who][: size - 1]
            status = None
            if past:
                status = "no_show" if hint == "noshow" else "completed"
            self.book("saar", c, self.today, hhmm, who, others, status=status, checked_in=started and hint != "noshow")
        for days_ago in (6, 13, 20):  # Khalid's 3 no-shows in 30 days (BR-95 flag)
            self.book("saar", 0, self.today - timedelta(days=days_ago), "17:30", "khalid", ["omar"], status="no_show")

    def background(self) -> None:
        keys = [k for k, *_ in PLAYERS]
        for spec in CLUBS:
            for offset in range(-28, 8):
                day = self.today + timedelta(days=offset)
                for c in range(spec.courts):
                    for ti, hhmm in enumerate(EVENING):
                        if spec.key == "riffa" and hhmm == "23:30":
                            continue  # Riffa closes at midnight
                        full = spec.full_evening and 2 <= ti <= 4 and offset >= 0
                        p = 1.0 if full else (0.07 if offset >= 0 else 0.02)
                        if self.rng.random() >= p:
                            continue
                        booker = self.rng.choice(keys)
                        others = self.rng.sample([k for k in keys if k != booker], self.rng.choice([0, 1, 3]))
                        mode = self.rng.choice(["at_club", "at_club", "full_card", "share_card"])
                        status = None
                        if offset < 0 and self.rng.random() < 0.12:
                            status = "cancelled"
                        self.book(spec.key, c, day, hhmm, booker, others, mode=mode, status=status)

    def extras(self) -> None:
        seef = self.clubs["seef"]
        for hhmm, n in (("20:30", 3), ("22:00", 1)):
            start = _local_dt(self.today + timedelta(days=1), hhmm)
            for key in ("hussain", "noor", "sayed", "fatima")[:n]:
                self.waitlist.append(
                    {
                        "_id": self.oid(),
                        "clubId": seef["_id"],
                        "courtId": None,
                        "slotStart": start,
                        "businessDate": (self.today + timedelta(days=1)).isoformat(),
                        "userId": self.users[key]["_id"],
                        "createdAt": self.now - timedelta(hours=5),
                        "notifiedAt": None,
                    }
                )
        completed = [b for b in self.bookings if b["status"] == "completed" and b["bookerId"]]
        for spec in CLUBS:
            club = self.clubs[spec.key]
            games = [b for b in completed if b["clubId"] == club["_id"]]
            demo = self.users["hussain"]["_id"]  # the demo player still has the Amwaj game to review
            # one review per (game, player) pair (BR: each player reviews a game once), spread across games
            pairs = [
                (g, p["userId"])
                for k in range(4)
                for g in games
                if k < len(g["players"]) and (p := g["players"][k])["userId"] not in (None, demo)
            ]
            for n, (stars, (b, reviewer)) in enumerate(zip(spec.rating, pairs, strict=False)):
                reported = spec.key == "juffair" and n == 1
                self.reviews.append(
                    {
                        "_id": self.oid(),
                        "clubId": club["_id"],
                        "bookingId": b["_id"],
                        "userId": reviewer,
                        "rating": stars,
                        "comment": REVIEW_TEXTS[n % len(REVIEW_TEXTS)]
                        if not reported
                        else "Overpriced and the manager was rude. Avoid.",
                        "reports": [
                            {
                                "userId": self.users["ali"]["_id"],
                                "reason": "abusive",
                                "note": None,
                                "at": self.now - timedelta(hours=6),
                            }
                        ]
                        if reported
                        else [],
                        "reportCount": 1 if reported else 0,
                        "status": "visible",
                        "createdAt": b["slotEnd"] + timedelta(hours=3),
                        "updatedAt": None,
                    }
                )
            club["ratingSum"] = sum(r["rating"] for r in self.reviews if r["clubId"] == club["_id"])
            club["ratingCount"] = sum(1 for r in self.reviews if r["clubId"] == club["_id"])
        z, m = self.users["ziyad"], self.users["mgr_saar"]
        entries = [
            (z, "club.approve", "clubs", self.clubs["riffa"]["_id"], "Riffa Rally House", 9),
            (m, "pricing.update", "clubs", self.clubs["saar"]["_id"], "Saar Padel Club · weekend evenings", 8),
            (
                None,
                "waitlist.notify",
                "waitlist_entries",
                self.clubs["seef"]["_id"],
                "Seef Glass Courts · 4 players",
                6,
            ),
            (z, "user.role", "users", self.users["khalid"]["_id"], "Khalid Ahmed → Player", 3),
        ]
        for actor, action, coll, doc_id, summary, hours in entries:
            self.audit.append(
                {
                    "_id": self.oid(),
                    "actorId": actor["_id"] if actor else "system",
                    "actorRole": actor["role"] if actor else "system",
                    "action": action,
                    "collection": coll,
                    "documentId": doc_id,
                    "summary": summary,
                    "before": None,
                    "after": None,
                    "ip": None,
                    "timestamp": self.now - timedelta(hours=hours),
                }
            )

    def build(self) -> None:
        self.people_and_clubs()
        self.story()
        self.saar_today()
        self.background()
        self.extras()


async def seed(*, reset: bool, password: str = DEMO_PASSWORD, today: date | None = None) -> dict[str, int]:
    """Write the dataset. With `reset`, every collection is emptied first (validators and indexes stay)."""
    db = get_db()
    await apply_schema(db)
    if not reset and await C.users().count_documents({}, limit=1):
        raise RuntimeError("The database already has data. Run with --reset to replace it.")
    s = Seeder(password, today=today)
    s.build()
    if reset:
        for name in await db.list_collection_names():
            if not name.startswith("system."):
                await db[name].delete_many({})
    batches = {
        "users": list(s.users.values()),
        "clubs": list(s.clubs.values()),
        "courts": [c for cs in s.courts.values() for c in cs],
        "bookings": s.bookings,
        "payments": s.payments,
        "notifications": s.notifications,
        "reviews": s.reviews,
        "waitlist_entries": s.waitlist,
        "audit_logs": s.audit,
    }
    counts: dict[str, int] = {}
    for name, docs in batches.items():
        if docs:
            await db[name].insert_many(docs, ordered=True)
        counts[name] = len(docs)
    return counts
