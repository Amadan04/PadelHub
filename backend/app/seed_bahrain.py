"""Seed dataset "bahrain": real padel clubs in Bahrain, with photos, players and a few weeks of activity.

    cd backend
    uv run python -m app.cli seed --reset --dataset bahrain

What is real: each club's name, its area and governorate, its venue where one is known (Bahrain Harbour,
The Ritz-Carlton), the number of courts and whether they are indoor or outdoor, as listed by padelmesh.com,
courtpro.com and Bahrain Confidential's 2025 guide (checked December 2026).

What is not: opening hours, prices and amenities are illustrative (the sources don't publish them), coordinates
are the centre of each club's area, not the club's gate, and every person, booking, review and CR number is made
up. Contact details are left empty on purpose (`listed=True`) so the app never shows a wrong number for a real
business.

Photos are freely licensed padel courts from Wikimedia Commons (CC0, CC BY, CC BY-SA), not photos of these clubs;
their alt text says so. Authors and licences are in padelhub_db/PHOTO_CREDITS.md, which must ship with them.

Demo logins (password PadelHub2026, or --password): hasan@padelhub.bh (player), manager.letspadel@padelhub.bh
(Let's Padel manager), admin@padelhub.bh (admin).
"""

from datetime import timedelta
from typing import Any, TypedDict

from app.core.time import fmt_when
from app.seed import ClubSpec, Seeder

# 960px thumbnails (a standard Wikimedia size): sharp on the Play cards at 2x, a third of the 1280px bytes.
# (path under commons/thumb, what the picture shows). Credits: padelhub_db/PHOTO_CREDITS.md, same keys.
PHOTOS: dict[str, tuple[str, str]] = {
    "covered_blue": ("7/72/Padel_court.jpg", "covered padel courts with blue turf under a high roof"),
    "covered_lounge": ("0/0d/Padel_court12.jpg", "covered padel courts with a beanbag lounge in front"),
    "glass_hall": (
        "4/46/Kith_Ivy_padel_court_in_Vanderbilt_Hall%2C_September_2025.jpg",
        "indoor glass padel court inside a large hall",
    ),
    "rally": ("9/97/Padel_Mouratoglou_Academy.jpg", "two players mid-rally on a blue glass-walled court"),
    "panoramic": (
        "1/17/Mejorset_Full_Panoramic_Padel_Court_Delivered_by_SG_Padel.jpg",
        "panoramic glass padel court with blue turf on grass",
    ),
    "glass_walls": (
        "6/62/Regent%27s_Park_padel_court%2C_showing_glass_walls_-_geograph.org.uk_-_7406792.jpg",
        "outdoor padel court seen through its glass walls",
    ),
    "twin_blue": (
        "c/c5/University_of_Cambridge_Padel_Courts.jpg",
        "outdoor padel court with bright blue turf and floodlights",
    ),
    "park_court": (
        "0/07/Padel_court_at_Hyde_Park_Tennis_Centre_-_geograph.org.uk_-_7408224.jpg",
        "players on an outdoor padel court with green turf",
    ),
    "red_frame": ("1/1f/Outdoor_padel_court_Mariestad.jpg", "outdoor padel court with a red frame and blue turf"),
    "block_court": ("1/13/Bagartorp_Padelbana_1000_Solnabilder.jpg", "outdoor padel court beside apartment blocks"),
    "aerial_pair": ("8/8c/Club_Kingswood_Padel.jpg", "aerial view of two blue padel courts next to a clubhouse"),
    "mountain_court": (
        "5/51/Cancha_de_p%C3%A1del_en_el_centro_deportivo_%22El_Tuc%C3%A1n%22.jpg",
        "outdoor padel court with blue turf and mesh fencing",
    ),
    "green_rally": (
        "b/b1/Padel_court%2C_Regent%27s_Park_-_geograph.org.uk_-_7406779.jpg",
        "a player serving on an outdoor green padel court",
    ),
}


def _photos(*keys: str) -> tuple[tuple[str, str], ...]:
    out = []
    for k in keys:
        path, what = PHOTOS[k]
        url = f"https://upload.wikimedia.org/wikipedia/commons/thumb/{path}/960px-{path.split('/')[-1]}"
        out.append((url, f"Representative photo: {what}"))
    return tuple(out)


def _mgr(name: str, key: str) -> tuple[str, str]:
    return (name, f"manager.{key}@padelhub.bh")


class Hours(TypedDict):
    open: str
    close: str
    first: str


LATE: Hours = {"open": "07:00", "close": "01:00", "first": "07:00"}
DAY: Hours = {"open": "08:30", "close": "01:00", "first": "08:30"}
EVE: Hours = {"open": "14:30", "close": "01:00", "first": "14:30"}
MIDNIGHT: Hours = {"open": "08:30", "close": "00:00", "first": "08:30"}

# Prices are fils per 90-minute slot (base, from 20:30). `rating` is the stars of the seeded reviews.
# fmt: off
SPECS = [
    ClubSpec(key="letspadel", name="Let's Padel", area="Seef", gov="Capital", address="The Ritz-Carlton, Bahrain, Seef",
             location=(26.2455, 50.5440), kind="indoor", courts=8, base=20000, peak=24000, **LATE,
             amenities=("Showers", "Lockers", "Café", "Coaching", "Racket hire", "Valet parking"),
             photos=_photos("covered_lounge", "glass_hall"), rating=(5, 5, 4, 5, 5, 4, 5, 5),
             manager=_mgr("Nadia Al-Mannai", "letspadel"), listed=True),
    ClubSpec(key="harbour", name="Harbour Padel", area="Manama", gov="Capital", address="Bahrain Harbour, Manama",
             location=(26.2432, 50.5795), kind="outdoor", courts=3, base=16000, peak=19000, **EVE,
             amenities=("Sea view", "Café", "Parking"), photos=_photos("panoramic", "glass_walls"),
             rating=(5, 4, 5, 5, 4), manager=_mgr("Sameer Al-Hashimi", "harbour"), listed=True),
    ClubSpec(key="skypadel", name="Sky Padel", area="Manama", gov="Capital", address="Lot 172, Manama",
             location=(26.2285, 50.5860), kind="outdoor", courts=3, base=17000, peak=20000, **EVE,
             amenities=("Rooftop", "City view", "Café"), photos=_photos("twin_blue", "park_court"),
             rating=(5, 5, 4, 5, 4), manager=_mgr("Rashed Al-Binali", "skypadel"), listed=True, full_evening=True),
    ClubSpec(key="padelbin", name="Padel B In", area="Nuwaidrat", gov="Capital",
             location=(26.1305, 50.5975), kind="indoor", courts=4, base=14000, peak=16000, **DAY,
             amenities=("Air conditioning", "Showers", "Parking"), photos=_photos("covered_blue", "rally"),
             rating=(5, 5, 4, 5), manager=_mgr("Hussain Al-Aradi", "padelbin"), listed=True),
    ClubSpec(key="warehouse", name="The Padel Warehouse", area="Tubli", gov="Capital",
             location=(26.1960, 50.5390), kind="indoor", courts=4, base=13000, peak=15500, **DAY,
             amenities=("Air conditioning", "Lockers", "Pro shop"), photos=_photos("glass_hall", "covered_blue"),
             rating=(4, 5, 4), manager=_mgr("Mahmood Al-Tubli", "warehouse"), listed=True),
    ClubSpec(key="kingdom", name="Padel Kingdom Bahrain", area="A'ali", gov="Northern",
             location=(26.1565, 50.5275), kind="indoor", courts=5, base=14000, peak=16500, **LATE,
             amenities=("Air conditioning", "Showers", "Coaching", "Parking"),
             photos=_photos("rally", "covered_lounge"), rating=(5, 4, 5, 5),
             manager=_mgr("Jaffar Al-Aali", "kingdom"), listed=True),
    ClubSpec(key="hawa", name="Hawa Padel", area="Saar", gov="Northern", address="Saar Avenue, Saar",
             location=(26.1890, 50.4875), kind="outdoor", courts=2, base=12000, peak=14000, **EVE,
             amenities=("Parking", "Juice bar"), photos=_photos("red_frame", "block_court"),
             rating=(4, 5, 4), manager=_mgr("Ebrahim Al-Saari", "hawa"), listed=True),
    ClubSpec(key="houseofpadel", name="House of Padel", area="Al Maqsha", gov="Northern",
             address="Road 5043, Al Maqsha", location=(26.2095, 50.5185), kind="outdoor", courts=2,
             base=11500, peak=13500, **EVE, amenities=("Parking",), photos=_photos("block_court", "green_rally"),
             rating=(4, 4, 5), manager=_mgr("Sayed Hashim Al-Alawi", "houseofpadel"), listed=True),
    ClubSpec(key="citypadel", name="City Padel", area="Al Sayh", gov="Northern",
             location=(26.2050, 50.4780), kind="outdoor", courts=3, base=12000, peak=14500, **EVE,
             amenities=("Parking", "Café"), photos=_photos("mountain_court", "red_frame"),
             rating=(5, 4, 4), manager=_mgr("Waleed Al-Sayegh", "citypadel"), listed=True),
    ClubSpec(key="propadel", name="Pro Padel", area="Al Hidd", gov="Muharraq",
             location=(26.2445, 50.6555), kind="outdoor", courts=3, base=13000, peak=15000, **EVE,
             amenities=("Roofed courts", "Coaching", "Parking"), photos=_photos("aerial_pair", "panoramic"),
             rating=(5, 4, 5, 4), manager=_mgr("Khalifa Al-Hiddi", "propadel"), listed=True),
    ClubSpec(key="thepadelclub", name="The Padel Club", area="Galali", gov="Muharraq", address="Galali, near Dilmunia",
             location=(26.2780, 50.6290), kind="outdoor", courts=5, base=14000, peak=17000, **EVE,
             amenities=("Sea breeze", "Café", "Parking"), photos=_photos("glass_walls", "twin_blue"),
             rating=(5, 5, 4, 5), manager=_mgr("Huda Al-Muharraqi", "thepadelclub"), listed=True),
    ClubSpec(key="time4padel", name="Time4Padel", area="Isa Town", gov="Southern",
             location=(26.1735, 50.5480), kind="outdoor", courts=4, base=11000, peak=13000, **MIDNIGHT,
             amenities=("Parking", "Lockers"), photos=_photos("park_court", "mountain_court"),
             rating=(4, 4, 5, 4), manager=_mgr("Yaqoob Al-Isawi", "time4padel"), listed=True),
    # Listed on padelmesh but waiting for approval here, so the admin queue has real entries.
    ClubSpec(key="zallaq", name="Zallaq Springs Padel", area="Zallaq", gov="Southern", address="Zallaq Springs, Zallaq",
             location=(26.0455, 50.4830), kind="outdoor", courts=2, base=13000, peak=13000, **EVE,
             amenities=("Parking", "Pool"), photos=_photos("green_rally"), rating=(),
             manager=_mgr("Mona Al-Zallaqi", "zallaq"), listed=True, status="pending"),
    ClubSpec(key="jarialshaikh", name="Jari AlShaikh Padel", area="Riffa", gov="Southern",
             location=(26.1290, 50.5550), kind="outdoor", courts=2, base=11000, peak=11000, **EVE,
             amenities=("Parking",), photos=_photos("block_court"), rating=(),
             manager=_mgr("Adel Al-Rifaei", "jarialshaikh"), listed=True, status="pending", created_days_ago=1),
]
# fmt: on

# Fictional players: common Bahraini names plus a few of the island's expat regulars.
PLAYERS = [
    ("hasan", "Hasan Ebrahim", "hasan@padelhub.bh"),
    ("ali", "Ali Radhi", "ali.radhi@padelhub.bh"),
    ("zainab", "Zainab Abdulla", "zainab@padelhub.bh"),
    ("yusuf", "Yusuf Saleh", "yusuf.saleh@padelhub.bh"),
    ("fatema", "Fatema Mahdi", "fatema.mahdi@padelhub.bh"),
    ("mohamed", "Mohamed Jaffar", "mohamed.jaffar@padelhub.bh"),
    ("maryam", "Maryam Isa", "maryam.isa@padelhub.bh"),
    ("jasim", "Jasim Habib", "jasim.habib@padelhub.bh"),
    ("noor", "Noor Abdulrahman", "noor.a@padelhub.bh"),
    ("abbas", "Abbas Mansoor", "abbas.m@padelhub.bh"),
    ("layla", "Layla Hameed", "layla.h@padelhub.bh"),
    ("hamad", "Hamad Rashid", "hamad.r@padelhub.bh"),
    ("dana", "Dana Yousif", "dana.y@padelhub.bh"),
    ("khalil", "Khalil Ibrahim", "khalil.i@gmail.com"),
    ("amina", "Amina Salman", "amina.s@padelhub.bh"),
    ("faisal", "Faisal Nabeel", "faisal.n@padelhub.bh"),
    ("rana", "Rana Adel", "rana.adel@padelhub.bh"),
    ("sayed", "Sayed Ahmed Shubbar", "sayed.shubbar@padelhub.bh"),
    ("rahul", "Rahul Menon", "rahul.menon@padelhub.bh"),
    ("sophie", "Sophie Clarke", "sophie.clarke@padelhub.bh"),
    ("carlos", "Carlos Romero", "carlos.romero@padelhub.bh"),
    ("aisha", "Aisha Kamal", "aisha.kamal@padelhub.bh"),
]


class BahrainSeeder(Seeder):
    SPECS = SPECS
    PLAYERS = PLAYERS
    ADMIN = ("admin", "Ziyad Alhajri", "admin@padelhub.bh")
    REVIEW_TEXTS = [
        "Courts were spotless and the lights are great for a late game. Booking took a minute.",
        "Good surface and friendly staff. Parking fills up after 8 on weekends.",
        "Our Thursday crew's favourite. Karak after the match is a must.",
        "A bit warm before sunset but perfect after 7pm.",
        "",
        "Easy to find, easy to book, we'll be back.",
    ]
    RATES = (0.09, 0.03)
    WEEKEND_BOOST = 1.6
    CANCEL_RATE = 0.1
    PARTY = (0, 1, 3, 3)

    def invite(self, key: str, b: dict[str, Any], i: int, title: str, label: str, ago: timedelta, **kw: Any) -> None:
        p = b["players"][i]
        self.notify(
            key,
            "invite_received",
            title,
            f"{label} · your share BHD {p['shareFils'] / 1000:.3f}",
            {"bookingId": b["_id"], "playerIndex": i, "invitationId": p["invitationId"], "path": "/alerts"},
            ago,
            **kw,
        )

    def story(self) -> None:
        """Hasan's screens: a game at Let's Padel tonight or tomorrow, Ali's invite, a Harbour game to review."""
        game_day = self.game_day()
        crew = ["ali", "zainab", "yusuf"]
        b = self.book("letspadel", 1, game_day, "19:00", "hasan", crew, mode="share_card", paid=("hasan", "zainab"))
        assert b is not None
        label = f"Let's Padel · Court 2 · {fmt_when(b['slotStart'], game_day)}"
        path = {"bookingId": b["_id"], "path": f"/b/{b['code']}"}
        self.notify(
            "hasan", "booking_confirmed", "Booking confirmed", f"{label} · {b['code']}", path, timedelta(hours=2)
        )
        for i, key in enumerate(crew, start=1):
            self.invite(key, b, i, "Hasan invited you to play", label, timedelta(hours=2), read=True, action="accepted")
        for weeks in range(1, 5):  # "Your usual": same crew, same court and time, the past four weeks
            self.book("letspadel", 1, game_day - timedelta(days=7 * weeks), "19:00", "hasan", crew)

        day = self.today + timedelta(days=2)
        crew2 = ["hasan", "fatema", "jasim"]
        r = self.book(
            "kingdom", 0, day, "20:30", "ali", crew2, mode="share_card", pending=("hasan",), paid=("ali", "fatema")
        )
        assert r is not None
        label = f"Padel Kingdom Bahrain · Court 1 · {fmt_when(r['slotStart'], day)}"
        self.invite("hasan", r, 1, "Ali invited you to play", label, timedelta(minutes=15), action="pending")

        past = self.today - timedelta(days=4)
        a = self.book("harbour", 0, past, "17:30", "hasan", ["ali", "noor", "rahul"], mode="full_card")
        assert a is not None
        a["reviewPromptSentAt"] = a["slotEnd"] + timedelta(hours=2)
        self.notify(
            "hasan",
            "review_prompt",
            "How was Harbour Padel?",
            f"Rate your game from {fmt_when(a['slotStart'], past).split(',')[0]}. It takes ten seconds.",
            {"bookingId": a["_id"], "clubSlug": "harbour-padel", "path": f"/b/{a['code']}"},
            timedelta(days=3),
            read=True,
        )

        for days_ago in (5, 12, 19):  # Khalil's three no-shows in 30 days (BR-95 flag)
            day = self.today - timedelta(days=days_ago)
            self.book("citypadel", 0, day, "19:00", "khalil", ["faisal"], status="no_show")

    def extras(self) -> None:
        tomorrow = self.today + timedelta(days=1)
        self.add_waitlist("skypadel", tomorrow, [("20:30", ("hasan", "dana", "sophie")), ("22:00", ("carlos",))])
        self.add_reviews("hasan", ("hawa", "Cheap rackets and grips, DM my Instagram for prices!!", "ali", "spam"))
        admin, mgr = self.users["admin"], self.users["mgr_letspadel"]
        self.add_audit(
            [
                (admin, "club.approve", "clubs", self.clubs["thepadelclub"]["_id"], "The Padel Club", 30),
                (mgr, "pricing.update", "clubs", self.clubs["letspadel"]["_id"], "Let's Padel · evening prices", 8),
                (
                    None,
                    "waitlist.notify",
                    "waitlist_entries",
                    self.clubs["skypadel"]["_id"],
                    "Sky Padel · 4 players",
                    6,
                ),
                (admin, "user.role", "users", self.users["khalil"]["_id"], "Khalil Ibrahim → Player", 3),
            ]
        )

    def build(self) -> None:
        self.people_and_clubs()
        self.story()
        self.background()
        self.extras()
