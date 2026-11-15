"""Booking creation (T1) and booking views (UC3, FR06-FR08; BR-30..BR-36, BR-40, BR-41)."""

import secrets
import urllib.parse
from datetime import date, datetime, timedelta
from typing import Any

from bson import ObjectId
from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError

from app.auth.deps import CurrentUser
from app.core.errors import AppError
from app.core.money import fils_from_decimal, fmt_bhd, to_d128, to_str
from app.core.time import ensure_utc, fmt_range, fmt_when, iso_z, utcnow
from app.db import collections as C
from app.db.transactions import Session, run_txn
from app.models.bookings import BookingIn, BookingOut, ClubRef, CourtRef, PlayerOut, ShareOut
from app.payments import gateway
from app.services import audit, charges, notifications, reviews, templates
from app.services.clubs import alternatives
from app.services.pricing import slot_price
from app.services.slots import effective_schedule, find_slot
from app.services.splits import equal_split, owes
from app.services.users import first_name, initials

CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
DAILY_LIMIT = 2
SLOT_MINUTES = 90


def new_code() -> str:
    return "PH-" + "".join(secrets.choice(CODE_ALPHABET) for _ in range(4))


def parse_slot_start(value: str) -> datetime:
    return ensure_utc(datetime.fromisoformat(value.replace("Z", "+00:00")))


def not_bookable(reason: str, message: str) -> AppError:
    return AppError("SLOT_NOT_BOOKABLE", message, 422, {"reason": reason})


async def load_court_and_club(court_id: ObjectId) -> tuple[dict[str, Any], dict[str, Any]]:
    court = await C.courts().find_one({"_id": court_id})
    if not court:
        raise AppError("NOT_FOUND", "That court doesn't exist.", 404)
    club = await C.clubs().find_one({"_id": court["clubId"]})
    if not club:
        raise AppError("NOT_FOUND", "That club doesn't exist.", 404)
    return court, club


async def fence_and_recheck(s: Session, club_id: ObjectId, court_id: ObjectId, start: datetime, now: datetime) -> None:
    """Inside the booking transaction: bump the court's `fence` and re-check BR-06 against the club and court as
    they are now (P-38).

    Without it a booking could commit at the same moment as a maintenance block or a schedule change that reads
    "no bookings affected" (write skew: neither transaction wrote what the other read). Every such change writes
    the court document too (`add_block`, `update_court`, and `fence_courts` for club-wide settings), so one of the
    two transactions now gets a write conflict, the driver re-runs it, and the re-run sees the other's result.
    """
    court = await C.courts().find_one_and_update(
        {"_id": court_id}, {"$inc": {"fence": 1}}, session=s, return_document=ReturnDocument.AFTER
    )
    club = await C.clubs().find_one({"_id": club_id}, session=s)
    if not court or not club:
        raise AppError("NOT_FOUND", "That court doesn't exist.", 404)
    check_bookable(club, court, start, now)


async def fence_courts(s: Session, club_id: ObjectId) -> None:
    """Club-wide settings changes (hours, special days, horizon) write every court of the club, so they conflict
    with a booking in progress on any of them (see fence_and_recheck)."""
    await C.courts().update_many({"clubId": club_id}, {"$inc": {"fence": 1}}, session=s)


def check_bookable(club: dict[str, Any], court: dict[str, Any], start: datetime, now: datetime) -> Any:
    """BR-06. Returns the grid Slot or raises SLOT_NOT_BOOKABLE with a reason."""
    if club.get("status") != "approved":
        raise not_bookable("club_not_approved", "This club isn't taking bookings right now.")
    if not court.get("isActive"):
        raise not_bookable("closed", "This court isn't available.")
    slot = find_slot(club, start)
    if slot is None:
        raise not_bookable("off_grid", "That isn't one of this club's slot times.")
    if slot.start <= now:
        raise not_bookable("past", "That slot has already started.")
    if slot.start > now + timedelta(days=int(club.get("bookingHorizonDays", 14))):
        raise not_bookable("beyond_horizon", "You can't book that far ahead yet.")
    for b in court.get("blocks") or []:
        if b["from"] < slot.end and b["to"] > slot.start:
            raise not_bookable("blocked", "That court is closed for maintenance then.")
    return slot


async def resolve_invitees(user: CurrentUser, invitees: list[Any]) -> list[dict[str, Any]]:
    """BR-31: existing players by id or email, or an email for someone without an account. No duplicates."""
    out: list[dict[str, Any]] = []
    seen: set[str] = {str(user.id), user.doc["email"]}
    for inv in invitees:
        target: dict[str, Any] | None = None
        if inv.userId:
            target = await C.users().find_one({"_id": ObjectId(inv.userId), "status": "active"})
            if not target:
                raise AppError("VALIDATION_ERROR", "One of the invited players doesn't exist.", 422)
        else:
            target = await C.users().find_one({"email": str(inv.email).lower(), "status": "active"})
        if target:
            if target["role"] != "player":
                raise AppError("VALIDATION_ERROR", f"{target['name']} can't be invited to play.", 422)
            key = str(target["_id"])
            if key in seen or target["email"] in seen:
                raise AppError("VALIDATION_ERROR", "Each player can only be invited once (not yourself).", 422)
            seen |= {key, target["email"]}
            out.append({"userId": target["_id"], "email": None, "name": target["name"]})
        else:
            addr = str(inv.email).lower()
            if addr in seen:
                raise AppError("VALIDATION_ERROR", "Each player can only be invited once (not yourself).", 422)
            seen.add(addr)
            out.append({"userId": None, "email": addr, "name": addr.split("@")[0]})
    return out


def player_doc(
    *, user_id: ObjectId | None, email: str | None, name: str, role: str, status: str, share: int
) -> dict[str, Any]:
    return {
        "userId": user_id,
        "email": email,
        "name": name,
        "role": role,
        "inviteStatus": status,
        "shareFils": share,
        "paidFils": 0,
        "cashFils": 0,
        "coveredByBooker": False,
        "invitationId": ObjectId() if role == "invitee" else None,
        "respondedAt": None,
    }


def when_text(b: dict[str, Any]) -> str:
    return fmt_when(b["slotStart"], date.fromisoformat(b["businessDate"]))


async def create_booking(user: CurrentUser, data: BookingIn, ip: str | None) -> dict[str, Any]:
    now = utcnow()
    start = parse_slot_start(data.slotStart)
    court, club = await load_court_and_club(ObjectId(data.courtId))
    slot = check_bookable(club, court, start, now)
    schedule = effective_schedule(club, slot.business_date)
    price = slot_price(club, court, schedule, slot)
    invitees = await resolve_invitees(user, data.invitees)
    shares = equal_split(price, 1 + len(invitees))

    booker = player_doc(user_id=user.id, email=None, name=user.name, role="booker", status="accepted", share=shares[0])
    players = [booker] + [
        player_doc(
            user_id=i["userId"],
            email=i["email"],
            name=i["name"],
            role="invitee",
            status="pending",
            share=shares[k + 1],
        )
        for k, i in enumerate(invitees)
    ]
    charge_now = {"full_card": price, "share_card": shares[0], "at_club": 0}[data.payMode]
    if data.payMode == "full_card":
        booker["paidFils"] = price
        for p in players[1:]:
            p["coveredByBooker"] = True
    elif data.payMode == "share_card":
        booker["paidFils"] = shares[0]

    bdate = slot.business_date.isoformat()
    email_invites: list[tuple[str, int]] = []
    notif_ids: list[ObjectId] = []
    booking: dict[str, Any] = {}

    card = gateway.ChargeOnce(data.cardToken, user.id) if data.cardToken else None

    async def work(s: Session) -> None:
        nonlocal booking
        notif_ids.clear()
        email_invites.clear()
        await fence_and_recheck(s, club["_id"], court["_id"], slot.start, now)
        booking = {
            "_id": ObjectId(),
            "code": new_code(),
            "clubId": club["_id"],
            "courtId": court["_id"],
            "slotStart": slot.start,
            "slotEnd": slot.end,
            "businessDate": bdate,
            "status": "confirmed",
            "checkedInAt": None,
            "price": to_d128(price),
            "payMode": data.payMode,
            "bookerId": user.id,
            "players": [dict(p) for p in players],
            "walkIn": None,
            "source": "app",
            "cancelledAt": None,
            "cancelledBy": None,
            "cancelledByRole": None,
            "lateCancellation": None,
            "cancelReason": None,
            "reminderSentAt": None,
            "createdAt": now,
            "updatedAt": None,
        }
        await C.bookings().insert_one(booking, session=s)  # E11000 uniq_confirmed_slot -> SLOT_TAKEN
        await C.day_counters().update_one(  # E11000 on _id when the limit is reached -> DAILY_LIMIT
            {"_id": f"{user.id}:{bdate}", "count": {"$lt": DAILY_LIMIT}},
            {"$inc": {"count": 1}, "$setOnInsert": {"expiresAt": slot.end + timedelta(days=2)}},
            upsert=True,
            session=s,
        )
        if charge_now > 0 and card:
            ch = card.charge(charge_now)  # declined -> CARD_DECLINED, rollback; a re-run reuses the charge
            await C.payments().insert_one(
                {
                    "bookingId": booking["_id"],
                    "clubId": club["_id"],
                    "payerId": user.id,
                    "playerIndex": 0,
                    "type": "charge",
                    "amount": to_d128(charge_now),
                    "method": "card",
                    "card": {"brand": ch.brand, "last4": ch.last4},
                    "gatewayRef": ch.ref,
                    "refundOf": None,
                    "allocations": [{"playerIndex": 0, "amount": charge_now}],
                    "createdBy": user.id,
                    "createdAt": now,
                },
                session=s,
            )
        label = f"{club['name']} · Court {court['number']} · {when_text(booking)}"
        notif_ids.append(
            await notifications.create(
                s,
                user.id,
                "booking_confirmed",
                "Booking confirmed",
                f"{label} · {booking['code']}",
                path=f"/b/{booking['code']}",
                data={"bookingId": booking["_id"], "code": booking["code"]},
            )
        )
        for idx, p in enumerate(booking["players"][1:], start=1):
            share_txt = (
                "paid by " + first_name(user.name) if p["coveredByBooker"] else f"your share {fmt_bhd(p['shareFils'])}"
            )
            if p["userId"]:
                notif_ids.append(
                    await notifications.create(
                        s,
                        p["userId"],
                        "invite_received",
                        f"{first_name(user.name)} invited you to play",
                        f"{label} · {share_txt}",
                        path="/alerts",
                        data={
                            "bookingId": booking["_id"],
                            "playerIndex": idx,
                            "invitationId": p["invitationId"],
                        },
                    )
                )
            else:
                email_invites.append((p["email"], idx))
        await C.waitlist().delete_many({"clubId": club["_id"], "slotStart": slot.start, "userId": user.id}, session=s)
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="booking.create",
            collection="bookings",
            document_id=booking["_id"],
            summary=f"{booking['code']} · {club['name']} · Court {court['number']}",
            after={"code": booking["code"], "slotStart": slot.start, "payMode": data.payMode, "price": price},
            ip=ip,
        )

    try:
        await _run_create(work, club, slot.start)
    except BaseException:
        # give back a charge made by a run that rolled back, but not when the commit went through although the
        # driver reported an error (the booking and its payment row exist): then this is a success
        if not await charges.void_unless_committed(card, booking.get("_id")):
            raise

    await notifications.deliver(notif_ids)
    for addr, idx in email_invites:
        await send_email_invite(booking, idx, addr, user.name, club, court)
    return booking


async def _run_create(work: Any, club: dict[str, Any], slot_start: datetime) -> None:
    for attempt in range(5):
        try:
            await run_txn(work)
            break
        except DuplicateKeyError as exc:
            text = str(exc)
            if "uniq_confirmed_slot" in text:
                alts = await alternatives(club["_id"], slot_start)
                raise AppError(
                    "SLOT_TAKEN",
                    "This slot was just taken.",
                    409,
                    {"alternatives": alts.model_dump()},
                ) from exc
            if "_id_" in text and "booking_day_counters" in text:
                raise AppError("DAILY_LIMIT", f"You already have {DAILY_LIMIT} bookings that day.", 409) from exc
            if "uniq_code" in text and attempt < 4:
                continue
            raise


async def send_email_invite(
    booking: dict[str, Any],
    idx: int,
    addr: str,
    booker_name: str,
    club: dict[str, Any],
    court: dict[str, Any],
) -> None:
    from app.services.auth import _create_token

    raw = await _create_token("invite", timedelta(days=15), email_addr=addr, bookingId=booking["_id"], playerIndex=idx)
    p = booking["players"][idx]
    share = "paid by " + first_name(booker_name) if p["coveredByBooker"] else f"Your share: {fmt_bhd(p['shareFils'])}"
    await notifications.email_address(
        addr,
        f"{first_name(booker_name)} invited you to play padel",
        f"{club['name']} · Court {court['number']} · {when_text(booking)}\n\n{share}",
        f"/invite/{raw}",
    )


# ---------------------------------------------------------------------------------------------- views


def viewer_role(b: dict[str, Any], user: CurrentUser) -> tuple[str, int | None]:
    for i, p in enumerate(b["players"]):
        if p.get("userId") == user.id:
            return ("booker" if i == 0 else "invitee"), i
    if user.role == "admin":
        return "admin", None
    if user.role == "club_manager" and user.club_id == b["clubId"]:
        return "manager", None
    return "none", None


async def net_card_paid(booking_id: ObjectId, session: Session | None = None) -> int:
    total = 0
    async for p in C.payments().find({"bookingId": booking_id, "method": "card"}, session=session):
        amt = fils_from_decimal(p["amount"])
        total += amt if p["type"] == "charge" else -amt if p["type"] == "refund" else 0
    return total


def is_late(b: dict[str, Any], club: dict[str, Any], now: datetime) -> bool:
    deadline = timedelta(hours=int(club.get("cancellationDeadlineHours", 6)))
    return bool(now > b["slotStart"] - deadline)


async def booking_out(
    b: dict[str, Any],
    user: CurrentUser,
    *,
    club: dict[str, Any] | None = None,
    court: dict[str, Any] | None = None,
    now: datetime | None = None,
    with_refund: bool = True,
) -> BookingOut:
    now = now or utcnow()
    club = club or await C.clubs().find_one({"_id": b["clubId"]}) or {}
    court = court or await C.courts().find_one({"_id": b["courtId"]}) or {}
    role, my_index = viewer_role(b, user)
    price = fils_from_decimal(b["price"])
    show_phone = role in ("manager", "admin")
    phones: dict[ObjectId, str | None] = {}
    if show_phone:
        ids = [p["userId"] for p in b["players"] if p.get("userId")]
        async for u in C.users().find({"_id": {"$in": ids}}, {"phone": 1}):
            phones[u["_id"]] = u.get("phone")
    # a cancelled booking owes nothing; show what each player got back instead (BR-52)
    cancelled = b["status"] == "cancelled"
    refunded: dict[int, int] = {}
    if cancelled:
        async for r in C.payments().find({"bookingId": b["_id"], "type": "refund"}, {"allocations": 1}):
            for a in r.get("allocations") or []:
                refunded[int(a["playerIndex"])] = refunded.get(int(a["playerIndex"]), 0) + int(a["amount"])
    players: list[PlayerOut] = []
    owed_total = 0
    for i, p in enumerate(b["players"]):
        active = p["inviteStatus"] in ("accepted", "pending")
        o = owes(p["shareFils"], p["paidFils"], p["coveredByBooker"]) if active and not cancelled else 0
        owed_total += o
        cash = int(p.get("cashFils", 0))
        method = None
        if p["coveredByBooker"]:
            method = "booker"
        elif p["paidFils"] > 0:
            method = "cash" if cash >= p["paidFils"] else "card" if cash == 0 else "mixed"
        players.append(
            PlayerOut(
                index=i,
                userId=str(p["userId"]) if p.get("userId") else None,
                name=p["name"],
                initials=initials(p["name"]),
                role=p["role"],
                inviteStatus=p["inviteStatus"],
                share=to_str(p["shareFils"]),
                shareFils=p["shareFils"],
                paidFils=p["paidFils"],
                owesFils=o,
                paid=active and not cancelled and o == 0,
                paidMethod=method,
                coveredByBooker=p["coveredByBooker"],
                isMe=p.get("userId") == user.id,
                refundedFils=refunded.get(i, 0),
                phone=phones.get(p["userId"]) if show_phone and p.get("userId") else None,
            )
        )
    if b.get("walkIn") and show_phone:
        walk_in = {"name": b["walkIn"]["name"], "phone": b["walkIn"].get("phone")}
    elif b.get("walkIn"):
        walk_in = {"name": b["walkIn"]["name"], "phone": None}
    else:
        walk_in = None
    confirmed_future = b["status"] == "confirmed" and b["slotStart"] > now
    can_cancel = confirmed_future and role in ("booker", "manager", "admin")
    late = is_late(b, club, now) if club else False
    refund_preview = 0
    if with_refund and can_cancel:
        net = await net_card_paid(b["_id"])
        refund_preview = 0 if (role == "booker" and late) else net
    me = players[my_index] if my_index is not None else None
    reviewable, my_rating = (
        await reviews.flags_for(b, user.id, now)
        if b["status"] == "completed" and my_index is not None
        else (False, None)
    )
    return BookingOut(
        id=str(b["_id"]),
        code=b["code"],
        club=ClubRef(
            id=str(club.get("_id", "")),
            slug=club.get("slug", ""),
            name=club.get("name", ""),
            area=club.get("area", ""),
            address=club.get("address", ""),
        ),
        court=CourtRef(
            id=str(court.get("_id", "")),
            number=int(court.get("number", 0)),
            name=court.get("name", ""),
            type=court.get("type", ""),
        ),
        slotStart=iso_z(b["slotStart"]),
        slotEnd=iso_z(b["slotEnd"]),
        businessDate=b["businessDate"],
        whenLabel=when_text(b),
        timeLabel=fmt_range(b["slotStart"], b["slotEnd"]),
        status=b["status"],
        checkedIn=b.get("checkedInAt") is not None,
        price=to_str(price),
        priceFils=price,
        payMode=b["payMode"],
        source=b.get("source", "app"),
        walkIn=walk_in,
        players=players,
        myRole=role,
        myIndex=my_index,
        myShareFils=me.shareFils if me else 0,
        myOwesFils=me.owesFils if me else 0,
        owedTotalFils=owed_total,
        canCancel=can_cancel,
        isLate=late,
        refundPreviewFils=refund_preview,
        cancellationDeadlineHours=int(club.get("cancellationDeadlineHours", 6)),
        lateCancellation=b.get("lateCancellation"),
        cancelledByRole=b.get("cancelledByRole"),
        createdAt=iso_z(b["createdAt"]),
        reviewable=reviewable,
        reviewed=my_rating is not None,
        myRating=my_rating,
    )


async def get_for_viewer(booking_id: ObjectId, user: CurrentUser) -> dict[str, Any]:
    b = await C.bookings().find_one({"_id": booking_id})
    if not b or viewer_role(b, user)[0] == "none":
        raise AppError("NOT_FOUND", "That booking doesn't exist.", 404)
    return b


async def list_mine(user: CurrentUser, scope: str, before: datetime | None, limit: int) -> list[dict[str, Any]]:
    now = utcnow()
    mine = {
        "$or": [
            {"bookerId": user.id},
            {"players": {"$elemMatch": {"userId": user.id, "inviteStatus": "accepted"}}},
        ]
    }
    if scope == "upcoming":
        query: dict[str, Any] = {
            **mine,
            "slotEnd": {"$gt": now},
            "status": {"$in": ["confirmed", "cancelled"]},
        }
        if before:
            query["slotStart"] = {"$gt": before}
        cursor = C.bookings().find(query).sort("slotStart", 1)
    else:
        query = {
            **mine,
            "$and": [{"$or": [{"slotEnd": {"$lte": now}}, {"status": {"$in": ["completed", "no_show"]}}]}],
        }
        if before:
            query["slotStart"] = {"$lt": before}
        cursor = C.bookings().find(query).sort("slotStart", -1)
    return [b async for b in cursor.limit(limit + 1)]


# ------------------------------------------------------------------------------------- share / calendar


def share_text(b: dict[str, Any], club: dict[str, Any], court: dict[str, Any], viewer_index: int | None) -> ShareOut:
    url = templates.url(f"/b/{b['code']}")
    players = b["players"]
    idx = viewer_index if viewer_index is not None else 0
    p = players[idx] if idx < len(players) else players[0]
    if b["payMode"] == "full_card":
        pay = f"Court paid by {first_name(players[0]['name'])}"
    else:
        active = [x for x in players if x["inviteStatus"] in ("accepted", "pending")]
        share = p["shareFils"] if p in active else (active[-1]["shareFils"] if active else 0)
        pay = f"Your share: {fmt_bhd(share)} (pay by card in the app or at the club)"
    text = (
        f"Padel at {club['name']}\n"
        f"Court {court['number']} · {when_text(b).split(',')[0]} · "
        f"{fmt_range(b['slotStart'], b['slotEnd'])}\n"
        f"{pay}\n{url}"
    )
    return ShareOut(text=text, url=url, waUrl="https://wa.me/?text=" + urllib.parse.quote(text))


def ics(b: dict[str, Any], club: dict[str, Any], court: dict[str, Any]) -> str:
    def dt(v: datetime) -> str:
        return ensure_utc(v).strftime("%Y%m%dT%H%M%SZ")

    def esc(v: str) -> str:
        return v.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")

    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//PadelHub//Bookings//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "BEGIN:VEVENT",
        f"UID:{b['code']}@padelhub",
        f"DTSTAMP:{dt(utcnow())}",
        f"DTSTART:{dt(b['slotStart'])}",
        f"DTEND:{dt(b['slotEnd'])}",
        f"SUMMARY:{esc(f'Padel · {club["name"]} · Court {court["number"]}')}",
        f"LOCATION:{esc(club.get('address', ''))}",
        f"DESCRIPTION:{esc(f'Booking {b["code"]} · ' + templates.url('/b/' + b['code']))}",
        "BEGIN:VALARM",
        "TRIGGER:-PT2H",
        "ACTION:DISPLAY",
        "DESCRIPTION:Padel in 2 hours",
        "END:VALARM",
        "END:VEVENT",
        "END:VCALENDAR",
    ]
    return "\r\n".join(lines) + "\r\n"
