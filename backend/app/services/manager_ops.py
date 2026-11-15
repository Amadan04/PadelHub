"""Club manager day-to-day operations (UC10, FR20-FR22): Today, booking status, walk-ins, no-show flags,
reports and CSV export (BR-36, BR-37, BR-93..BR-96)."""

import csv
import io
from collections import defaultdict
from datetime import date, datetime, timedelta
from typing import Any

from bson import ObjectId
from pymongo.errors import DuplicateKeyError

from app.auth.deps import CurrentUser
from app.core.errors import AppError
from app.core.money import fils_from_decimal, to_d128, to_str
from app.core.time import fmt_day, fmt_range, iso_z, local_today, parse_ymd, to_local, utcnow
from app.db import collections as C
from app.db.transactions import Session, run_txn
from app.models.manager import WalkInIn
from app.services import audit
from app.services.bookings import (
    check_bookable,
    fence_and_recheck,
    load_court_and_club,
    new_code,
    parse_slot_start,
    player_doc,
    when_text,
)
from app.services.clubs import alternatives
from app.services.manager_settings import load_club
from app.services.pricing import slot_price
from app.services.slots import Slot, effective_schedule, slots_for

HELD = ["confirmed", "completed", "no_show"]
CHECK_IN_EARLY = timedelta(minutes=30)
AUTO_COMPLETE_AFTER = timedelta(minutes=30)  # D11
EDIT_WINDOW = timedelta(days=7)  # BR-37
FLAG_WINDOW = timedelta(days=60)  # BR-95
FLAG_MIN = 3
STATUS_LABEL = {"booked": "Booked", "checked_in": "Checked in", "completed": "Completed", "no_show": "No-show"}


def short_name(name: str) -> str:
    """'Ahmed Khalil' -> 'Ahmed K.'"""
    parts = name.split()
    if len(parts) < 2:
        return parts[0] if parts else "Player"
    return f"{parts[0]} {parts[-1][0]}."


def cell_label(b: dict[str, Any]) -> str:
    """'Ahmed K. +3' for app bookings, 'Walk-in · Hamad' for walk-ins."""
    if b.get("walkIn"):
        prefix = "Phone" if b.get("source") == "phone" else "Walk-in"
        return f"{prefix} · {b['walkIn']['name']}"
    others = sum(1 for p in b["players"][1:] if p["inviteStatus"] in ("accepted", "pending"))
    return short_name(b["players"][0]["name"]) + (f" +{others}" if others else "")


def display_status(b: dict[str, Any]) -> str:
    if b["status"] == "confirmed":
        return "checked_in" if b.get("checkedInAt") else "booked"
    return str(b["status"])


async def flags(club_id: ObjectId, now: datetime | None = None) -> list[dict[str, Any]]:
    """BR-95: players with >= 3 no-shows at this club in the last 60 days (every accepted player on the booking)."""
    now = now or utcnow()
    pipeline: list[dict[str, Any]] = [
        {"$match": {"clubId": club_id, "status": "no_show", "slotStart": {"$gte": now - FLAG_WINDOW}}},
        {"$unwind": "$players"},
        {"$match": {"players.userId": {"$ne": None}, "players.inviteStatus": "accepted"}},
        {"$sort": {"slotStart": 1}},
        {"$group": {"_id": "$players.userId", "name": {"$last": "$players.name"}, "dates": {"$push": "$businessDate"}}},
        {"$match": {f"dates.{FLAG_MIN - 1}": {"$exists": True}}},
        {"$sort": {"name": 1}},
    ]
    out = []
    async for row in await C.bookings().aggregate(pipeline):
        days = [fmt_day(parse_ymd(d)) for d in row["dates"]]
        out.append(
            {
                "userId": str(row["_id"]),
                "name": short_name(row["name"]),
                "noShows": row["dates"],
                "noShowLabels": days,
                "message": f"{short_name(row['name'])} has {len(days)} no-shows in the last 60 days.",
            }
        )
    return out


def _blocked(court: dict[str, Any], slot: Slot) -> bool:
    return any(b["from"] < slot.end and b["to"] > slot.start for b in court.get("blocks") or [])


async def today(user: CurrentUser, day: date | None) -> dict[str, Any]:
    club = await load_club(user)
    now = utcnow()
    day = day or local_today()
    schedule = effective_schedule(club, day)
    slots = slots_for(schedule)
    courts = [c async for c in C.courts().find({"clubId": club["_id"], "isActive": True}).sort("number", 1)]
    bookings = [
        b
        async for b in C.bookings().find(
            {"clubId": club["_id"], "businessDate": day.isoformat(), "status": {"$in": HELD}}
        )
    ]
    by_cell = {(b["courtId"], b["slotStart"]): b for b in bookings}
    flagged = await flags(club["_id"], now)
    flagged_ids = {f["userId"] for f in flagged}
    horizon_end = now + timedelta(days=int(club.get("bookingHorizonDays", 14)))
    approved = club.get("status") == "approved"

    cells: list[list[dict[str, Any]]] = []
    in_play: list[int] = []
    for court in courts:
        row: list[dict[str, Any]] = []
        for slot in slots:
            b = by_cell.get((court["_id"], slot.start))
            if b is not None:
                st = display_status(b)
                row.append(
                    {
                        "kind": "booking",
                        "bookingId": str(b["_id"]),
                        "label": cell_label(b),
                        "status": st,
                        "statusLabel": STATUS_LABEL[st],
                        "flagged": any(str(p.get("userId")) in flagged_ids for p in b["players"] if p.get("userId")),
                    }
                )
                if st == "checked_in" and slot.start - CHECK_IN_EARLY <= now < slot.end:
                    in_play.append(int(court["number"]))
            elif slot.start <= now:
                row.append({"kind": "past"})
            elif _blocked(court, slot):
                row.append({"kind": "blocked"})
            elif not approved or slot.start > horizon_end:
                row.append({"kind": "closed"})
            else:
                row.append({"kind": "free"})
        cells.append(row)

    statuses = [display_status(b) for b in bookings]
    return {
        "club": {
            "id": str(club["_id"]),
            "name": club["name"],
            "slug": club["slug"],
            "status": club.get("status"),
            "rejection": (
                {"reasonCode": rej.get("reasonCode"), "note": rej.get("note")}
                if (rej := club.get("rejection"))
                else None
            ),
        },
        "date": day.isoformat(),
        "dateLabel": fmt_day(day),
        "isToday": day == local_today(),
        "courts": [
            {"id": str(c["_id"]), "number": c["number"], "name": c.get("name") or f"Court {c['number']}"}
            for c in courts
        ],
        "slots": [
            {
                "start": iso_z(s.start),
                "end": iso_z(s.end),
                "label": f"{to_local(s.start):%H:%M}",
                "range": fmt_range(s.start, s.end),
            }
            for s in slots
        ],
        "cells": cells,
        "inPlay": sorted(set(in_play)),
        "kpis": {
            "bookings": len(bookings),
            "checkedIn": statuses.count("checked_in"),
            "completed": statuses.count("completed"),
            "noShows": statuses.count("no_show"),
        },
        "flags": flagged,
    }


async def _load_for_manager(user: CurrentUser, booking_id: ObjectId, s: Session | None = None) -> dict[str, Any]:
    b = await C.bookings().find_one({"_id": booking_id}, session=s)
    if not b or b["clubId"] != user.club_id:
        raise AppError("NOT_FOUND", "That booking doesn't exist.", 404)
    return b


async def booking_detail(user: CurrentUser, booking_id: ObjectId) -> dict[str, Any]:
    """Manager view of one booking, incl. players' phones (D15: managers of the club they booked at)."""
    await load_club(user)
    b = await _load_for_manager(user, booking_id)
    court = await C.courts().find_one({"_id": b["courtId"]}) or {}
    ids = [p["userId"] for p in b["players"] if p.get("userId")]
    phones = {u["_id"]: u.get("phone") async for u in C.users().find({"_id": {"$in": ids}}, {"phone": 1})}
    flagged_ids = {f["userId"] for f in await flags(b["clubId"])}
    now = utcnow()
    players = []
    if b.get("walkIn"):
        players.append(
            {"name": b["walkIn"]["name"], "phone": b["walkIn"].get("phone"), "role": "walk_in", "flagged": False}
        )
    else:
        for p in b["players"]:
            if p["inviteStatus"] not in ("accepted", "pending"):
                continue
            paid = p["paidFils"] >= p["shareFils"] or p.get("coveredByBooker")
            players.append(
                {
                    "name": p["name"],
                    "phone": phones.get(p["userId"]) if p.get("userId") else None,
                    "role": p["role"],
                    "pending": p["inviteStatus"] == "pending",
                    "paid": bool(paid),
                    "flagged": str(p.get("userId")) in flagged_ids,
                }
            )
    st = display_status(b)
    return {
        "id": str(b["_id"]),
        "code": b["code"],
        "courtNumber": court.get("number"),
        "slotStart": iso_z(b["slotStart"]),
        "slotEnd": iso_z(b["slotEnd"]),
        "range": fmt_range(b["slotStart"], b["slotEnd"]),
        "whenLabel": when_text(b),
        "label": cell_label(b),
        "status": st,
        "statusLabel": STATUS_LABEL[st],
        "source": b.get("source", "app"),
        "payMode": b["payMode"],
        "price": to_str(fils_from_decimal(b["price"])),
        "players": players,
        "actions": allowed_actions(b, now),
        "canCancel": b["status"] == "confirmed" and b["slotStart"] > now,
    }


def allowed_actions(b: dict[str, Any], now: datetime) -> list[str]:
    st, start, end = b["status"], b["slotStart"], b["slotEnd"]
    out: list[str] = []
    if st == "confirmed":
        if not b.get("checkedInAt") and start - CHECK_IN_EARLY <= now <= end:
            out.append("check_in")
        if now >= start:
            out += ["complete", "no_show"]
        if b.get("checkedInAt"):
            out.append("undo")
    elif st in ("completed", "no_show") and now <= end + EDIT_WINDOW:
        out.append("no_show" if st == "completed" else "complete")
        if now < end + AUTO_COMPLETE_AFTER:
            out.append("undo")
    return out


async def set_status(user: CurrentUser, booking_id: ObjectId, action: str, ip: str | None) -> dict[str, Any]:
    """BR-93 check-in window, BR-37 completed <-> no_show for 7 days, all audit logged."""
    await load_club(user)

    async def work(s: Session) -> None:
        b = await _load_for_manager(user, booking_id, s)
        now = utcnow()
        if action not in allowed_actions(b, now):
            msg = {
                "check_in": "Check-in opens 30 minutes before the game and closes when it ends.",
                "complete": "A game can be marked completed once it has started.",
                "no_show": "A no-show can be marked once the game has started.",
                "undo": "There's nothing to undo on this booking.",
            }[action]
            raise AppError("INVALID_STATUS_CHANGE", msg, 409, {"actions": allowed_actions(b, now)})
        before = {"status": b["status"], "checkedIn": bool(b.get("checkedInAt"))}
        upd: dict[str, Any] = {"updatedAt": now}
        if action == "check_in":
            upd["checkedInAt"] = now
        elif action == "complete":
            upd |= {"status": "completed", "statusChangedAt": now}
        elif action == "no_show":
            upd |= {"status": "no_show", "checkedInAt": None, "statusChangedAt": now}
        elif b["status"] == "confirmed":
            upd["checkedInAt"] = None
        else:
            upd |= {"status": "confirmed", "statusChangedAt": now}
        res = await C.bookings().update_one(
            {"_id": b["_id"], "status": b["status"], "checkedInAt": b.get("checkedInAt")}, {"$set": upd}, session=s
        )
        if res.modified_count != 1:
            raise AppError("CONFLICT", "This booking just changed. Refresh and try again.", 409)
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action=f"booking.{action}",
            collection="bookings",
            document_id=b["_id"],
            summary=f"{b['code']} · {cell_label(b)}",
            before=before,
            after={
                "status": upd.get("status", b["status"]),
                "checkedIn": bool(upd.get("checkedInAt", b.get("checkedInAt"))),
            },
            ip=ip,
        )

    await run_txn(work)
    return await booking_detail(user, booking_id)


async def add_walk_in(user: CurrentUser, data: WalkInIn, ip: str | None) -> dict[str, Any]:
    """BR-94: no account, pay at the club, same guard and grid rules, no daily limit."""
    club = await load_club(user)
    now = utcnow()
    start = parse_slot_start(data.slotStart)
    court, court_club = await load_court_and_club(ObjectId(data.courtId))
    if court_club["_id"] != club["_id"]:
        raise AppError("NOT_FOUND", "That court doesn't exist.", 404)
    slot = check_bookable(club, court, start, now)
    price = slot_price(club, court, effective_schedule(club, slot.business_date), slot)
    name = " ".join(data.walkIn.name.split())
    booking: dict[str, Any] = {}

    async def work(s: Session) -> None:
        # the same P-38 fence as an app booking: a block or schedule change committing meanwhile conflicts with
        # this transaction instead of both succeeding (a walk-in inside a maintenance block or on a closed day)
        await fence_and_recheck(s, club["_id"], court["_id"], slot.start, now)
        booking.clear()
        booking.update(
            {
                "_id": ObjectId(),
                "code": new_code(),
                "clubId": club["_id"],
                "courtId": court["_id"],
                "slotStart": slot.start,
                "slotEnd": slot.end,
                "businessDate": slot.business_date.isoformat(),
                "status": "confirmed",
                "checkedInAt": None,
                "price": to_d128(price),
                "payMode": "at_club",
                "bookerId": None,
                "players": [
                    player_doc(user_id=None, email=None, name=name, role="booker", status="accepted", share=price)
                ],
                "walkIn": {"name": name, "phone": data.walkIn.phone},
                "source": data.source,
                "cancelledAt": None,
                "cancelledBy": None,
                "cancelledByRole": None,
                "lateCancellation": None,
                "cancelReason": None,
                "reminderSentAt": None,
                "createdAt": now,
                "updatedAt": None,
            }
        )
        await C.bookings().insert_one(booking, session=s)
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="booking.walk_in",
            collection="bookings",
            document_id=booking["_id"],
            summary=f"{booking['code']} · {club['name']} · Court {court['number']} · {name}",
            after={"code": booking["code"], "slotStart": slot.start, "source": data.source, "price": price},
            ip=ip,
        )

    for attempt in range(5):
        try:
            await run_txn(work)
            break
        except DuplicateKeyError as exc:
            if "uniq_confirmed_slot" in str(exc):
                alts = await alternatives(club["_id"], slot.start)
                raise AppError(
                    "SLOT_TAKEN", "This slot was just taken.", 409, {"alternatives": alts.model_dump()}
                ) from exc
            if "uniq_code" in str(exc) and attempt < 4:
                continue
            raise
    return await booking_detail(user, booking["_id"])


# ---------- reports (BR-96) ----------


def week_bounds(day: date) -> tuple[date, date]:
    """Sun..Sat week containing `day`."""
    start = day - timedelta(days=(day.weekday() + 1) % 7)
    return start, start + timedelta(days=6)


def week_label(start: date, end: date) -> str:
    """'Week 45 · 1–7 Nov' (ISO week of the Monday, matching the design)."""
    week = (start + timedelta(days=1)).isocalendar().week
    left = f"{start.day}" if start.month == end.month else f"{start.day} {fmt_day(start).split()[-1]}"
    return f"Week {week} · {left}–{end.day} {fmt_day(end).split()[-1]}"


def parse_range(from_: str | None, to: str | None) -> tuple[date, date]:
    if not from_ and not to:
        return week_bounds(local_today())
    try:
        a = parse_ymd(from_ or to or "")
        b = parse_ymd(to or from_ or "")
    except ValueError as exc:
        raise AppError("VALIDATION_ERROR", "Dates are YYYY-MM-DD.", 422) from exc
    if b < a:
        raise AppError("VALIDATION_ERROR", "The end date is before the start date.", 422)
    if (b - a).days > 92:
        raise AppError("VALIDATION_ERROR", "Reports cover at most 93 days.", 422)
    return a, b


async def _period(club: dict[str, Any], courts: list[dict[str, Any]], a: date, b: date) -> dict[str, Any]:
    bookable: dict[ObjectId, int] = defaultdict(int)
    bookable_at: dict[str, int] = defaultdict(int)
    d = a
    while d <= b:
        for slot in slots_for(effective_schedule(club, d)):
            for c in courts:
                if not _blocked(c, slot):
                    bookable[c["_id"]] += 1
                    bookable_at[f"{to_local(slot.start):%H:%M}"] += 1
        d += timedelta(days=1)
    rows = [
        x
        async for x in C.bookings().find(
            {"clubId": club["_id"], "businessDate": {"$gte": a.isoformat(), "$lte": b.isoformat()}}
        )
    ]
    held = [x for x in rows if x["status"] in HELD]
    per_court: dict[ObjectId, int] = defaultdict(int)
    per_time: dict[str, int] = defaultdict(int)
    for x in held:
        per_court[x["courtId"]] += 1
        per_time[f"{to_local(x['slotStart']):%H:%M}"] += 1
    completed = sum(1 for x in held if x["status"] == "completed")
    no_shows = sum(1 for x in held if x["status"] == "no_show")
    total_bookable = sum(bookable.values())
    return {
        "rows": rows,
        "occupancy": round(100 * len(held) / total_bookable, 1) if total_bookable else 0.0,
        "bookings": len(held),
        "noShowRate": round(100 * no_shows / (completed + no_shows), 1) if completed + no_shows else 0.0,
        "revenueFils": sum(fils_from_decimal(x["price"]) for x in held if x["status"] == "completed"),
        "byCourt": [
            {
                "courtId": str(c["_id"]),
                "number": c["number"],
                "label": f"Court {c['number']}",
                "pct": round(100 * per_court[c["_id"]] / bookable[c["_id"]]) if bookable[c["_id"]] else 0,
            }
            for c in courts
        ],
        "peak": [
            {"time": t, "bookings": per_time[t], "pct": round(100 * per_time[t] / n) if n else 0}
            for t, n in sorted(bookable_at.items(), key=lambda kv: (kv[0] < "06:00", kv[0]))
        ],
    }


async def reports(user: CurrentUser, from_: str | None, to: str | None) -> dict[str, Any]:
    club = await load_club(user)
    a, b = parse_range(from_, to)
    span = (b - a).days + 1
    courts = [c async for c in C.courts().find({"clubId": club["_id"], "isActive": True}).sort("number", 1)]
    cur = await _period(club, courts, a, b)
    prev = await _period(club, courts, a - timedelta(days=span), a - timedelta(days=1))
    is_week = span == 7 and week_bounds(a) == (a, b)
    return {
        "from": a.isoformat(),
        "to": b.isoformat(),
        "label": week_label(a, b) if is_week else f"{fmt_day(a)} – {fmt_day(b)}",
        "isWeek": is_week,
        "kpis": {
            "occupancy": cur["occupancy"],
            "bookings": cur["bookings"],
            "noShowRate": cur["noShowRate"],
            "revenue": to_str(cur["revenueFils"]),
        },
        "deltas": {
            "occupancy": round(cur["occupancy"] - prev["occupancy"], 1),
            "bookings": cur["bookings"] - prev["bookings"],
            "noShowRate": round(cur["noShowRate"] - prev["noShowRate"], 1),
            "revenue": to_str(cur["revenueFils"] - prev["revenueFils"]),
        },
        "peakHours": cur["peak"],
        "occupancyByCourt": cur["byCourt"],
        "csvName": csv_name(club["slug"], a, b, is_week),
    }


def csv_name(slug: str, a: date, b: date, is_week: bool) -> str:
    if is_week:
        return f"{slug}-report-week-{(a + timedelta(days=1)).isocalendar().week}.csv"
    return f"{slug}-report-{a.isoformat()}_{b.isoformat()}.csv"


CSV_COLUMNS = [
    "code",
    "date",
    "start",
    "end",
    "court",
    "status",
    "checked_in",
    "source",
    "booked_by",
    "players",
    "pay_mode",
    "price_bhd",
    "paid_bhd",
    "late_cancellation",
]


def _csv_safe(value: str) -> str:
    """Spreadsheet formula injection guard (OWASP CSV injection)."""
    return "'" + value if value[:1] in ("=", "+", "-", "@", "\t", "\r") else value


async def report_csv(user: CurrentUser, from_: str | None, to: str | None) -> tuple[str, str]:
    club = await load_club(user)
    a, b = parse_range(from_, to)
    is_week = (b - a).days == 6 and week_bounds(a) == (a, b)
    numbers = {c["_id"]: c["number"] async for c in C.courts().find({"clubId": club["_id"]}, {"number": 1})}
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\n")
    w.writerow(CSV_COLUMNS)
    cursor = (
        C.bookings()
        .find({"clubId": club["_id"], "businessDate": {"$gte": a.isoformat(), "$lte": b.isoformat()}})
        .sort([("slotStart", 1), ("courtId", 1)])
    )
    async for x in cursor:
        active = [p for p in x["players"] if p["inviteStatus"] in ("accepted", "pending")]
        paid = sum(p["paidFils"] for p in x["players"])
        w.writerow(
            [
                x["code"],
                x["businessDate"],
                f"{to_local(x['slotStart']):%H:%M}",
                f"{to_local(x['slotEnd']):%H:%M}",
                numbers.get(x["courtId"], ""),
                x["status"],
                "yes" if x.get("checkedInAt") else "no",
                x.get("source", "app"),
                _csv_safe(x["walkIn"]["name"] if x.get("walkIn") else x["players"][0]["name"]),
                len(active),
                x["payMode"],
                to_str(fils_from_decimal(x["price"])),
                to_str(paid),
                "" if x["status"] != "cancelled" else ("yes" if x.get("lateCancellation") else "no"),
            ]
        )
    return csv_name(club["slug"], a, b, is_week), buf.getvalue()
