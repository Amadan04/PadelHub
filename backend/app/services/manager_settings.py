"""Club settings for managers (UC9: FR18, FR19; BR-02..BR-10, BR-90..BR-92).

Every update matches on `version` (optimistic concurrency) and is audited. Changes that would leave confirmed
future bookings off the grid (hours, special days, deactivating a court, maintenance) are rejected with the
affected bookings unless the manager asks to cancel them; those cancellations run in the same transaction and
always refund in full (club cancellations are never late).
"""

from datetime import date, timedelta
from typing import Any

from bson import ObjectId

from app.auth.deps import CurrentUser
from app.core.errors import AppError
from app.core.money import fils_from_decimal, to_d128, to_str
from app.core.time import iso_z, local_today, utcnow
from app.db import collections as C
from app.db.transactions import Session, run_txn
from app.models.manager import (
    BandIn,
    BlockIn,
    ClubPatchIn,
    CourtIn,
    CourtPatchIn,
    DayIn,
    PricingIn,
    ScheduleIn,
    SpecialIn,
)
from app.services import audit, notifications
from app.services.bookings import when_text
from app.services.cancellation import cancel_in
from app.services.pricing import validate_bands
from app.services.slots import DaySchedule, describe_day, effective_schedule, find_slot, validate_day_entry

DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]


def _bands(bands: list[BandIn]) -> list[dict[str, Any]]:
    return [{"days": sorted(b.days), "from": b.from_, "price": to_d128(fils_from_decimal(b.price))} for b in bands]


def _band_out(b: dict[str, Any]) -> dict[str, Any]:
    return {"days": b["days"], "from": b["from"], "price": to_str(fils_from_decimal(b["price"]))}


def _day(d: DayIn) -> dict[str, Any]:
    if d.closed:
        return {"day": d.day, "closed": True}
    entry = {"day": d.day, "closed": False, "open": d.open, "close": d.close, "firstSlot": d.firstSlot or d.open}
    err = validate_day_entry(entry)
    if err:
        raise AppError(
            "VALIDATION_ERROR",
            f"{DAY_NAMES[d.day]}: {err}",
            422,
            {"fields": [{"field": f"day{d.day}", "message": err}]},
        )
    return entry


def week_previews(club: dict[str, Any]) -> list[dict[str, Any]]:
    """Slot preview line per weekday, e.g. '6 slots: 16:00, 17:30, …' (screen: Hours & slots)."""
    today = local_today()
    out = []
    for i in range(7):
        d = today + timedelta(days=(i - (today.isoweekday() % 7)) % 7)
        sch = effective_schedule({**club, "specialSchedules": []}, d)
        out.append({"day": i, "preview": describe_day(sch)})
    return out


async def load_club(user: CurrentUser, session: Session | None = None) -> dict[str, Any]:
    if user.role != "club_manager" or not user.club_id:
        raise AppError("FORBIDDEN", "You don't manage a club.", 403)
    club = await C.clubs().find_one({"_id": user.club_id}, session=session)
    if not club or user.id not in club.get("managerIds", []):
        raise AppError("FORBIDDEN", "You don't manage this club.", 403)
    return club


async def club_out(club: dict[str, Any]) -> dict[str, Any]:
    courts = [c async for c in C.courts().find({"clubId": club["_id"]}).sort("number", 1)]
    return {
        "id": str(club["_id"]),
        "slug": club["slug"],
        "name": club["name"],
        "governorate": club["governorate"],
        "area": club["area"],
        "address": club["address"],
        "contact": club.get("contact") or {},
        "crNumber": club.get("crNumber"),
        "amenities": club.get("amenities") or [],
        "photos": club.get("photos") or [],
        "weeklySchedule": club["weeklySchedule"],
        "weekPreview": week_previews(club),
        "specialSchedules": [
            {
                **{k: v for k, v in sp.items() if k != "priceBands"},
                "id": str(sp["_id"]),
                "_id": None,
                "priceBands": [_band_out(b) for b in sp.get("priceBands") or []] or None,
            }
            for sp in club.get("specialSchedules") or []
        ],
        "priceBands": [_band_out(b) for b in club.get("priceBands") or []],
        "cancellationDeadlineHours": club.get("cancellationDeadlineHours", 6),
        "bookingHorizonDays": club.get("bookingHorizonDays", 14),
        "status": club["status"],
        "rejection": club.get("rejection"),
        "version": club["version"],
        "courts": [court_out(c) for c in courts],
    }


def court_out(c: dict[str, Any]) -> dict[str, Any]:
    now = utcnow()
    return {
        "id": str(c["_id"]),
        "number": c["number"],
        "name": c["name"],
        "type": c["type"],
        "surface": c["surface"],
        "isActive": c["isActive"],
        "priceBands": [_band_out(b) for b in c.get("priceBands") or []] or None,
        "blocks": [
            {"id": str(b["_id"]), "from": iso_z(b["from"]), "to": iso_z(b["to"]), "reason": b["reason"]}
            for b in c.get("blocks") or []
            if b["to"] > now
        ],
        "version": c["version"],
    }


def _stale(latest: Any) -> AppError:
    return AppError(
        "VERSION_CONFLICT",
        "Someone else changed these settings. Here's the latest version. Reapply your change.",
        409,
        {"latest": latest},
    )


async def _versioned_club_update(s: Session, club: dict[str, Any], version: int, set_: dict[str, Any]) -> None:
    res = await C.clubs().update_one(
        {"_id": club["_id"], "version": version},
        {"$set": {**set_, "updatedAt": utcnow()}, "$inc": {"version": 1}},
        session=s,
    )
    if res.modified_count != 1:
        fresh = await C.clubs().find_one({"_id": club["_id"]}, session=s)
        raise _stale(await club_out(fresh) if fresh else None)


def _booking_brief(b: dict[str, Any], courts: dict[ObjectId, int]) -> dict[str, Any]:
    return {
        "id": str(b["_id"]),
        "code": b["code"],
        "courtNumber": courts.get(b["courtId"]),
        "whenLabel": when_text(b),
        "slotStart": iso_z(b["slotStart"]),
        "players": [p["name"] for p in b["players"] if p["inviteStatus"] in ("accepted", "pending")]
        or [(b.get("walkIn") or {}).get("name", "Walk-in")],
    }


async def _future_bookings(s: Session, club_id: ObjectId, extra: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    q = {"clubId": club_id, "status": "confirmed", "slotStart": {"$gt": utcnow()}, **(extra or {})}
    return [b async for b in C.bookings().find(q, session=s)]


async def _resolve_conflicts(
    s: Session, user: CurrentUser, club: dict[str, Any], conflicts: list[dict[str, Any]], cancel: bool, reason: str
) -> list[ObjectId]:
    if not conflicts:
        return []
    courts = {c["_id"]: c["number"] async for c in C.courts().find({"clubId": club["_id"]}, session=s)}
    if not cancel:
        raise AppError(
            "SCHEDULE_CONFLICT",
            f"This affects {len(conflicts)} booking{'s' if len(conflicts) != 1 else ''}. "
            "Players will be refunded in full and notified if you cancel them.",
            409,
            {"bookings": [_booking_brief(b, courts) for b in conflicts]},
        )
    ids: list[ObjectId] = []
    for b in conflicts:
        _, n_ids = await cancel_in(s, b["_id"], user, reason=reason, ip=None, as_club=True)
        ids.extend(n_ids)
    return ids


def _off_grid(club_after: dict[str, Any], bookings: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Bookings whose slot no longer exists on the new grid (BR-07)."""
    out = []
    for b in bookings:
        slot = find_slot(club_after, b["slotStart"])
        if slot is None or slot.business_date.isoformat() != b["businessDate"]:
            out.append(b)
    return out


async def update_schedule(user: CurrentUser, data: ScheduleIn, ip: str | None) -> dict[str, Any]:
    weekly = [_day(d) for d in sorted(data.weeklySchedule, key=lambda d: d.day)]
    ids: list[ObjectId] = []

    async def work(s: Session) -> None:
        ids.clear()
        club = await load_club(user, s)
        after = {**club, "weeklySchedule": weekly}
        err = validate_bands(club["priceBands"], _sample_week(after))
        if err:
            raise AppError("VALIDATION_ERROR", err + ". Update prices first or add a band.", 422)
        conflicts = _off_grid(after, await _future_bookings(s, club["_id"]))
        ids.extend(await _resolve_conflicts(s, user, club, conflicts, data.cancelConflicts, "Opening hours changed"))
        await _versioned_club_update(s, club, data.version, {"weeklySchedule": weekly})
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="club.schedule",
            collection="clubs",
            document_id=club["_id"],
            summary=club["name"],
            before={"weeklySchedule": club["weeklySchedule"]},
            after={"weeklySchedule": weekly},
            ip=ip,
        )

    await run_txn(work)
    await notifications.deliver(ids)
    return await club_out(await load_club(user))


def _sample_week(club: dict[str, Any]) -> list[DaySchedule]:
    today = local_today()
    return [effective_schedule({**club, "specialSchedules": []}, today + timedelta(days=i)) for i in range(7)]


async def update_pricing(user: CurrentUser, data: PricingIn, ip: str | None) -> dict[str, Any]:
    bands = _bands(data.priceBands)

    async def work(s: Session) -> None:
        club = await load_club(user, s)
        err = validate_bands(bands, _sample_week(club))
        if err:
            raise AppError("VALIDATION_ERROR", err, 422)
        await _versioned_club_update(s, club, data.version, {"priceBands": bands})
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="pricing.update",
            collection="clubs",
            document_id=club["_id"],
            summary=club["name"],
            after={"priceBands": [_band_out(b) for b in bands]},
            ip=ip,
        )

    await run_txn(work)
    return await club_out(await load_club(user))


async def update_profile(user: CurrentUser, data: ClubPatchIn, ip: str | None) -> dict[str, Any]:
    async def work(s: Session) -> None:
        club = await load_club(user, s)
        set_: dict[str, Any] = {}
        for field in (
            "name",
            "governorate",
            "area",
            "address",
            "amenities",
            "cancellationDeadlineHours",
            "bookingHorizonDays",
        ):
            v = getattr(data, field)
            if v is not None:
                set_[field] = v
        if data.crNumber is not None:
            if club["status"] == "approved" and data.crNumber != club.get("crNumber"):
                raise AppError("FORBIDDEN", "The CR number can't change after approval. Contact PadelHub.", 403)
            set_["crNumber"] = data.crNumber
        if data.photos is not None:
            set_["photos"] = [p.model_dump() for p in data.photos]
        if data.contactPhone is not None:
            set_["contact.phone"] = data.contactPhone
        if data.contactEmail is not None:
            set_["contact.email"] = str(data.contactEmail).lower()
        if not set_:
            raise AppError("BAD_REQUEST", "Nothing to change.", 400)
        await _versioned_club_update(s, club, data.version, set_)
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="club.update",
            collection="clubs",
            document_id=club["_id"],
            summary=club["name"],
            before={k.split(".")[0]: club.get(k.split(".")[0]) for k in set_},
            after=set_,
            ip=ip,
        )

    await run_txn(work)
    return await club_out(await load_club(user))


async def resubmit(user: CurrentUser, ip: str | None) -> dict[str, Any]:
    async def work(s: Session) -> None:
        club = await load_club(user, s)
        if club["status"] != "rejected":
            raise AppError("CONFLICT", "Only a rejected club can be resubmitted.", 409)
        await C.clubs().update_one(
            {"_id": club["_id"]},
            {"$set": {"status": "pending", "updatedAt": utcnow()}, "$inc": {"version": 1}},
            session=s,
        )
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="club.resubmit",
            collection="clubs",
            document_id=club["_id"],
            summary=club["name"],
            ip=ip,
        )

    await run_txn(work)
    return await club_out(await load_club(user))


def _special(data: SpecialIn, sid: ObjectId) -> dict[str, Any]:
    sp: dict[str, Any] = {
        "_id": sid,
        "label": data.label,
        "fromDate": data.fromDate,
        "toDate": data.toDate,
        "closed": data.closed,
    }
    if not data.closed:
        sp |= {"open": data.open, "close": data.close, "firstSlot": data.firstSlot or data.open}
        err = validate_day_entry({"closed": False, **{k: sp[k] for k in ("open", "close", "firstSlot")}})
        if err:
            raise AppError("VALIDATION_ERROR", err, 422)
        sp["priceBands"] = _bands(data.priceBands) if data.priceBands else None
    return sp


async def upsert_special(
    user: CurrentUser, data: SpecialIn, special_id: ObjectId | None, ip: str | None
) -> dict[str, Any]:
    ids: list[ObjectId] = []

    async def work(s: Session) -> None:
        ids.clear()
        club = await load_club(user, s)
        others = [sp for sp in club.get("specialSchedules") or [] if sp["_id"] != special_id]
        if special_id and len(others) == len(club.get("specialSchedules") or []):
            raise AppError("NOT_FOUND", "That special day doesn't exist.", 404)
        for sp in others:
            if not (data.toDate < sp["fromDate"] or data.fromDate > sp["toDate"]):
                raise AppError("CONFLICT", f"Overlaps with “{sp['label']}”.", 409)
        if len(others) >= 20:
            raise AppError("CONFLICT", "A club can have at most 20 special schedules.", 409)
        new = _special(data, special_id or ObjectId())
        specials = sorted([*others, new], key=lambda sp: sp["fromDate"])
        after = {**club, "specialSchedules": specials}
        if not data.closed:
            sch = effective_schedule(after, date.fromisoformat(data.fromDate))
            err = validate_bands(sch.price_bands or club["priceBands"], [sch])
            if err:
                raise AppError("VALIDATION_ERROR", err, 422)
        rng = {"businessDate": {"$gte": data.fromDate, "$lte": data.toDate}}
        conflicts = _off_grid(after, await _future_bookings(s, club["_id"], rng))
        ids.extend(
            await _resolve_conflicts(s, user, club, conflicts, data.cancelConflicts, f"Special schedule: {data.label}")
        )
        await _versioned_club_update(s, club, data.version, {"specialSchedules": specials})
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="club.special_schedule",
            collection="clubs",
            document_id=club["_id"],
            summary=f"{club['name']} · {data.label}",
            after={"label": data.label, "from": data.fromDate, "to": data.toDate, "closed": data.closed},
            ip=ip,
        )

    await run_txn(work)
    await notifications.deliver(ids)
    return await club_out(await load_club(user))


async def delete_special(user: CurrentUser, special_id: ObjectId, version: int, ip: str | None) -> dict[str, Any]:
    async def work(s: Session) -> None:
        club = await load_club(user, s)
        specials = [sp for sp in club.get("specialSchedules") or [] if sp["_id"] != special_id]
        if len(specials) == len(club.get("specialSchedules") or []):
            raise AppError("NOT_FOUND", "That special day doesn't exist.", 404)
        conflicts = _off_grid({**club, "specialSchedules": specials}, await _future_bookings(s, club["_id"]))
        await _resolve_conflicts(s, user, club, conflicts, False, "")
        await _versioned_club_update(s, club, version, {"specialSchedules": specials})
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="club.special_schedule_delete",
            collection="clubs",
            document_id=club["_id"],
            summary=club["name"],
            ip=ip,
        )

    await run_txn(work)
    return await club_out(await load_club(user))


# ---------------------------------------------------------------------------------------------- courts


async def create_court(user: CurrentUser, data: CourtIn, ip: str | None) -> dict[str, Any]:
    out: dict[str, Any] = {}

    async def work(s: Session) -> None:
        club = await load_club(user, s)
        last = await C.courts().find_one({"clubId": club["_id"]}, sort=[("number", -1)], session=s)
        number = (last["number"] if last else 0) + 1
        if number > 40:
            raise AppError("CONFLICT", "A club can have at most 40 courts.", 409)
        court = {
            "_id": ObjectId(),
            "clubId": club["_id"],
            "name": data.name,
            "number": number,
            "type": data.type,
            "surface": data.surface,
            "priceBands": None,
            "blocks": [],
            "isActive": True,
            "version": 1,
            "createdAt": utcnow(),
            "updatedAt": None,
        }
        await C.courts().insert_one(court, session=s)
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="court.create",
            collection="courts",
            document_id=court["_id"],
            summary=f"{club['name']} · {data.name}",
            after={"name": data.name, "type": data.type},
            ip=ip,
        )
        out["c"] = court

    await run_txn(work)
    return court_out(out["c"])


async def _load_court(s: Session, club: dict[str, Any], court_id: ObjectId) -> dict[str, Any]:
    court = await C.courts().find_one({"_id": court_id, "clubId": club["_id"]}, session=s)
    if not court:
        raise AppError("NOT_FOUND", "That court doesn't exist.", 404)
    return court


async def update_court(user: CurrentUser, court_id: ObjectId, data: CourtPatchIn, ip: str | None) -> dict[str, Any]:
    ids: list[ObjectId] = []
    out: dict[str, Any] = {}

    async def work(s: Session) -> None:
        ids.clear()
        club = await load_club(user, s)
        court = await _load_court(s, club, court_id)
        set_: dict[str, Any] = {
            k: getattr(data, k) for k in ("name", "type", "surface", "isActive") if getattr(data, k) is not None
        }
        if data.clearPriceBands:
            set_["priceBands"] = None
        elif data.priceBands is not None:
            bands = _bands(data.priceBands)
            err = validate_bands(bands, _sample_week(club))
            if err:
                raise AppError("VALIDATION_ERROR", err, 422)
            set_["priceBands"] = bands
        if data.isActive is False and court["isActive"]:
            conflicts = await _future_bookings(s, club["_id"], {"courtId": court_id})
            ids.extend(await _resolve_conflicts(s, user, club, conflicts, data.cancelConflicts, "Court closed"))
        if not set_:
            raise AppError("BAD_REQUEST", "Nothing to change.", 400)
        res = await C.courts().update_one(
            {"_id": court_id, "version": data.version},
            {"$set": {**set_, "updatedAt": utcnow()}, "$inc": {"version": 1}},
            session=s,
        )
        if res.modified_count != 1:
            fresh = await C.courts().find_one({"_id": court_id}, session=s)
            raise _stale(court_out(fresh) if fresh else None)
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="court.update",
            collection="courts",
            document_id=court_id,
            summary=f"{club['name']} · {court['name']}",
            before={k: court.get(k) for k in set_ if k != "priceBands"},
            after={k: v for k, v in set_.items() if k != "priceBands"},
            ip=ip,
        )
        out["c"] = await C.courts().find_one({"_id": court_id}, session=s)

    await run_txn(work)
    await notifications.deliver(ids)
    return court_out(out["c"])


async def add_block(user: CurrentUser, court_id: ObjectId, data: BlockIn, ip: str | None) -> dict[str, Any]:
    """BR-08: maintenance block; overlapping bookings are listed, or cancelled with full refunds on request."""
    ids: list[ObjectId] = []
    out: dict[str, Any] = {}

    async def work(s: Session) -> None:
        ids.clear()
        club = await load_club(user, s)
        court = await _load_court(s, club, court_id)
        if data.to <= utcnow():
            raise AppError("VALIDATION_ERROR", "The block must end in the future.", 422)
        if data.to - data.from_ > timedelta(days=60):
            raise AppError("VALIDATION_ERROR", "Blocks can be at most 60 days long.", 422)
        overlap = {"courtId": court_id, "slotStart": {"$lt": data.to}, "slotEnd": {"$gt": data.from_}}
        conflicts = await _future_bookings(s, club["_id"], overlap)
        ids.extend(
            await _resolve_conflicts(s, user, club, conflicts, data.cancelAffected, f"Maintenance: {data.reason}")
        )
        block = {"_id": ObjectId(), "from": data.from_, "to": data.to, "reason": data.reason, "createdBy": user.id}
        now = utcnow()
        await C.courts().update_one({"_id": court_id}, {"$pull": {"blocks": {"to": {"$lte": now}}}}, session=s)
        await C.courts().update_one(
            {"_id": court_id}, {"$push": {"blocks": block}, "$set": {"updatedAt": now}}, session=s
        )
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="court.block",
            collection="courts",
            document_id=court_id,
            summary=f"{club['name']} · {court['name']} · {data.reason}",
            after={"from": data.from_, "to": data.to, "cancelled": len(conflicts)},
            ip=ip,
        )
        out["block"] = {"id": str(block["_id"]), "from": iso_z(data.from_), "to": iso_z(data.to), "reason": data.reason}
        out["cancelled"] = len(conflicts)

    await run_txn(work)
    await notifications.deliver(ids)
    return out


async def remove_block(user: CurrentUser, court_id: ObjectId, block_id: ObjectId, ip: str | None) -> None:
    """Removing a block frees slots: everyone waiting on them is told (BR-61)."""
    ids: list[ObjectId] = []

    async def work(s: Session) -> None:
        ids.clear()
        club = await load_club(user, s)
        court = await _load_court(s, club, court_id)
        block = next((b for b in court.get("blocks") or [] if b["_id"] == block_id), None)
        if not block:
            raise AppError("NOT_FOUND", "That block doesn't exist.", 404)
        await C.courts().update_one({"_id": court_id}, {"$pull": {"blocks": {"_id": block_id}}}, session=s)
        now = utcnow()
        q = {
            "clubId": club["_id"],
            "slotStart": {"$gte": max(block["from"], now), "$lt": block["to"]},
            "$or": [{"courtId": court_id}, {"courtId": None}],
        }
        async for w in C.waitlist().find(q, session=s):
            taken = await C.bookings().count_documents(
                {"courtId": court_id, "slotStart": w["slotStart"], "status": "confirmed"}, session=s
            )
            if taken:
                continue
            ids.append(
                await notifications.create(
                    s,
                    w["userId"],
                    "slot_freed",
                    "A court just freed up!",
                    f"{club['name']} · Court {court['number']} · {when_text(w)}. Everyone on the waitlist got this. "
                    "First to book gets it.",
                    path=f"/clubs/{club['slug']}?date={w['businessDate']}",
                    data={
                        "clubId": club["_id"],
                        "clubSlug": club["slug"],
                        "courtId": court_id,
                        "slotStart": w["slotStart"].isoformat(),
                        "businessDate": w["businessDate"],
                    },
                )
            )
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="court.unblock",
            collection="courts",
            document_id=court_id,
            summary=f"{club['name']} · {court['name']}",
            ip=ip,
        )

    await run_txn(work)
    await notifications.deliver(ids)
