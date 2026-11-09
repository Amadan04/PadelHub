"""Admin console (UC11: FR22, FR23; BR-90, BR-100..BR-102, BR-83): clubs, users and roles, review moderation,
audit log. Every change is audited in the same transaction and the affected people are notified."""

import re
from datetime import datetime, timedelta
from typing import Any

from bson import ObjectId
from bson.errors import InvalidId

from app.auth.deps import CurrentUser
from app.core.errors import AppError
from app.core.time import iso_z, local_midnight_utc, parse_ymd, utcnow
from app.db import collections as C
from app.db.transactions import Session, run_txn
from app.models.admin import RejectIn, UserPatchIn
from app.services import audit, notifications
from app.services.audit import redact
from app.services.auth import revoke_all_sessions
from app.services.cancellation import cancel_in
from app.services.users import initials

PAGE = 20
REJECT_TEXT = {
    "missing_cr": "Missing CR document",
    "address_unclear": "Address or location unclear",
    "duplicate": "Duplicate of an existing club",
    "other": "Other",
}
REPORT_TEXT = {
    "offensive": "offensive language",
    "spam": "spam",
    "not_about_club": "not about the club",
    "other": "other",
}
PHONE_RE = re.compile(r"^\+973[136]\d{7}$")


def _oid(value: str) -> ObjectId:
    try:
        return ObjectId(value)
    except (InvalidId, TypeError) as exc:
        raise AppError("NOT_FOUND", "Not found.", 404) from exc


def _page(cursor: str | None) -> dict[str, Any]:
    if not cursor:
        return {}
    try:
        return {"_id": {"$lt": ObjectId(cursor)}}
    except (InvalidId, TypeError) as exc:
        raise AppError("VALIDATION_ERROR", "Bad cursor.", 422) from exc


def _search(q: str | None, fields: list[str]) -> dict[str, Any]:
    q = (q or "").strip()
    if not q:
        return {}
    rx = {"$regex": re.escape(q[:60]), "$options": "i"}
    return {"$or": [{f: rx} for f in fields]}


def rejection_text(r: dict[str, Any] | None) -> str:
    if not r:
        return ""
    base = REJECT_TEXT.get(r.get("reasonCode") or "", r.get("reasonCode") or "")
    return f"{base}. {r['note']}" if r.get("note") else base


# ---------- overview ----------


async def overview() -> dict[str, Any]:
    return {
        "clubsLive": await C.clubs().count_documents({"status": "approved"}),
        "pending": await C.clubs().count_documents({"status": "pending"}),
        "reportedReviews": await C.reviews().count_documents({"status": "visible", "reportCount": {"$gt": 0}}),
    }


# ---------- clubs (BR-90, BR-100) ----------


async def _club_row(c: dict[str, Any]) -> dict[str, Any]:
    managers = [
        u
        async for u in C.users().find(
            {"_id": {"$in": c.get("managerIds") or []}}, {"name": 1, "email": 1, "phone": 1, "status": 1}
        )
    ]
    courts = await C.courts().count_documents({"clubId": c["_id"]})
    phone = (c.get("contact") or {}).get("phone") or ""
    m = managers[0] if managers else None
    return {
        "id": str(c["_id"]),
        "name": c["name"],
        "slug": c["slug"],
        "governorate": c["governorate"],
        "area": c["area"],
        "address": c["address"],
        "status": c["status"],
        "courts": courts,
        "crNumber": c.get("crNumber"),
        "contactPhone": phone or None,
        "manager": {"id": str(m["_id"]), "name": m["name"], "email": m["email"], "phone": m.get("phone")}
        if m
        else None,
        "checks": {"crDocument": bool(c.get("crNumber")), "phoneVerified": bool(PHONE_RE.match(phone))},
        "rejection": (
            {"reasonCode": c["rejection"].get("reasonCode"), "note": c["rejection"].get("note")}
            if c.get("rejection")
            else None
        ),
        "submittedAt": iso_z(c.get("updatedAt") or c["createdAt"]),
        "createdAt": iso_z(c["createdAt"]),
    }


async def list_clubs(status: str | None, q: str | None, cursor: str | None) -> dict[str, Any]:
    query: dict[str, Any] = {**_page(cursor), **_search(q, ["name", "area", "slug"])}
    if status:
        if status not in ("pending", "approved", "rejected", "suspended"):
            raise AppError("VALIDATION_ERROR", "Unknown status.", 422)
        query["status"] = status
    docs = [c async for c in C.clubs().find(query).sort("_id", -1).limit(PAGE + 1)]
    more = len(docs) > PAGE
    docs = docs[:PAGE]
    return {"items": [await _club_row(c) for c in docs], "nextCursor": str(docs[-1]["_id"]) if more else None}


async def get_club(club_id: str) -> dict[str, Any]:
    c = await C.clubs().find_one({"_id": _oid(club_id)})
    if not c:
        raise AppError("NOT_FOUND", "That club doesn't exist.", 404)
    row = await _club_row(c)
    row["courtList"] = [
        {"id": str(k["_id"]), "number": k["number"], "name": k["name"], "type": k["type"], "isActive": k["isActive"]}
        async for k in C.courts().find({"clubId": c["_id"]}).sort("number", 1)
    ]
    return row


_VERB = {"approve": "approved", "reject": "rejected", "suspend": "suspended", "reinstate": "reinstated"}
_TRANSITIONS = {
    "approve": (("pending",), "approved"),
    "reject": (("pending",), "rejected"),
    "suspend": (("approved",), "suspended"),
    "reinstate": (("suspended",), "approved"),
}


async def club_action(
    admin: CurrentUser,
    club_id: str,
    action: str,
    ip: str | None,
    *,
    reject: RejectIn | None = None,
    reason: str | None = None,
) -> dict[str, Any]:
    """BR-90 lifecycle. The managers are notified with the reason (rejection/suspension)."""
    allowed_from, to = _TRANSITIONS[action]
    oid = _oid(club_id)
    ids: list[ObjectId] = []

    async def work(s: Session) -> None:
        ids.clear()
        c = await C.clubs().find_one({"_id": oid}, session=s)
        if not c:
            raise AppError("NOT_FOUND", "That club doesn't exist.", 404)
        if c["status"] not in allowed_from:
            raise AppError(
                "INVALID_STATUS_CHANGE",
                f"{c['name']} can't be {_VERB[action]} while it is {c['status']}.",
                409,
            )
        now = utcnow()
        set_: dict[str, Any] = {"status": to, "updatedAt": now}
        if action == "approve":
            set_ |= {"approvedAt": now, "rejection": None}
        elif action == "reject" and reject:
            set_["rejection"] = {
                "reasonCode": reject.reasonCode,
                "note": (reject.note or "").strip() or None,
                "at": now,
                "by": admin.id,
            }
        elif action == "suspend":
            set_["suspension"] = {"reason": reason, "at": now, "by": admin.id}
        elif action == "reinstate":
            set_["suspension"] = None
        res = await C.clubs().update_one(
            {"_id": oid, "status": c["status"]}, {"$set": set_, "$inc": {"version": 1}}, session=s
        )
        if res.modified_count != 1:
            raise AppError("CONFLICT", "This club just changed. Refresh and try again.", 409)
        if action == "approve":
            title, body = "Your club is live", f"{c['name']} is approved and now visible to players."
            type_ = "club_approved"
        elif action == "reject":
            title, body = (
                "Your club needs changes",
                f"Changes needed: {rejection_text(set_['rejection']).rstrip('.')}. Fix and resubmit.",
            )
            type_ = "club_rejected"
        elif action == "suspend":
            title, body = f"{c['name']} is suspended", f"Your club is hidden from players. Reason: {reason}"
            type_ = "club_suspended"
        else:
            title, body = f"{c['name']} is live again", "Your club is visible to players again."
            type_ = "club_approved"
        for mid in c.get("managerIds") or []:
            ids.append(await notifications.create(s, mid, type_, title, body, path="/manager", data={"clubId": oid}))
        await audit.record(
            s,
            actor_id=admin.id,
            actor_role=admin.role,
            action=f"club.{action}",
            collection="clubs",
            document_id=oid,
            summary=c["name"],
            before={"status": c["status"]},
            after={"status": to, "reason": rejection_text(set_.get("rejection")) or reason},
            ip=ip,
        )

    await run_txn(work)
    await notifications.deliver(ids)
    return await get_club(club_id)


# ---------- users (BR-101) ----------


async def _user_row(u: dict[str, Any], clubs: dict[ObjectId, str]) -> dict[str, Any]:
    return {
        "id": str(u["_id"]),
        "name": u["name"],
        "username": u["username"],
        "email": u["email"],
        "phone": u.get("phone"),
        "role": u["role"],
        "status": u["status"],
        "initials": initials(u["name"]),
        "club": {"id": str(u["clubId"]), "name": clubs.get(u["clubId"], "")} if u.get("clubId") else None,
        "createdAt": iso_z(u["createdAt"]),
    }


async def list_users(q: str | None, role: str | None, status: str | None, cursor: str | None) -> dict[str, Any]:
    query: dict[str, Any] = {**_page(cursor), "status": {"$ne": "deleted"}}
    digits = re.sub(r"\D", "", q or "")
    search = _search(q, ["name", "email", "username"])
    if search and len(digits) >= 3:
        search["$or"].append({"phone": {"$regex": re.escape(digits)}})
    query |= search
    if role:
        if role not in ("player", "club_manager", "admin"):
            raise AppError("VALIDATION_ERROR", "Unknown role.", 422)
        query["role"] = role
    if status:
        if status not in ("active", "deactivated"):
            raise AppError("VALIDATION_ERROR", "Unknown status.", 422)
        query["status"] = status
    docs = [u async for u in C.users().find(query).sort("_id", -1).limit(PAGE + 1)]
    more = len(docs) > PAGE
    docs = docs[:PAGE]
    club_ids = [u["clubId"] for u in docs if u.get("clubId")]
    clubs = {c["_id"]: c["name"] async for c in C.clubs().find({"_id": {"$in": club_ids}}, {"name": 1})}
    return {
        "items": [await _user_row(u, clubs) for u in docs],
        "nextCursor": str(docs[-1]["_id"]) if more else None,
    }


async def patch_user(admin: CurrentUser, user_id: str, data: UserPatchIn, ip: str | None) -> dict[str, Any]:
    oid = _oid(user_id)
    if oid == admin.id and (data.status == "deactivated" or (data.role and data.role != "admin")):
        raise AppError("FORBIDDEN", "You can't deactivate or demote yourself.", 403)
    ids: list[ObjectId] = []
    cancelled = {"n": 0}

    async def work(s: Session) -> None:
        ids.clear()
        cancelled["n"] = 0
        u = await C.users().find_one({"_id": oid, "status": {"$ne": "deleted"}}, session=s)
        if not u:
            raise AppError("NOT_FOUND", "That user doesn't exist.", 404)
        now = utcnow()
        before = {"role": u["role"], "clubId": u.get("clubId"), "status": u["status"]}
        set_: dict[str, Any] = {"updatedAt": now}
        if data.role:
            new_club = _oid(data.clubId) if data.role == "club_manager" and data.clubId else None
            if new_club and not await C.clubs().find_one({"_id": new_club}, {"_id": 1}, session=s):
                raise AppError("NOT_FOUND", "That club doesn't exist.", 404)
            if u.get("clubId") and u.get("clubId") != new_club:
                await C.clubs().update_one({"_id": u["clubId"]}, {"$pull": {"managerIds": oid}}, session=s)
            if new_club:
                await C.clubs().update_one({"_id": new_club}, {"$addToSet": {"managerIds": oid}}, session=s)
            set_ |= {"role": data.role, "clubId": new_club}
        if data.status:
            set_["status"] = data.status
        after = {
            "role": set_.get("role", u["role"]),
            "clubId": set_.get("clubId", u.get("clubId")),
            "status": set_.get("status", u["status"]),
        }
        if after == before:
            raise AppError("BAD_REQUEST", "Nothing to change.", 400)
        await C.users().update_one({"_id": oid}, {"$set": set_, "$inc": {"tokenVersion": 1}}, session=s)
        await revoke_all_sessions(oid, session=s)
        if data.status == "deactivated" and u["status"] != "deactivated":
            # future bookings as booker are cancelled by the club rule: never late, full refunds
            async for b in C.bookings().find(
                {"bookerId": oid, "status": "confirmed", "slotStart": {"$gt": now}}, {"_id": 1}, session=s
            ):
                _, n_ids = await cancel_in(s, b["_id"], admin, reason="Account deactivated", ip=ip, as_club=True)
                ids.extend(n_ids)
                cancelled["n"] += 1
        if data.status and data.status != u["status"]:
            title = "Your account is deactivated" if data.status == "deactivated" else "Your account is active again"
            body = (
                "An administrator deactivated your PadelHub account. Contact support if you think this is a mistake."
                if data.status == "deactivated"
                else "You can log in and book again."
            )
            ids.append(await notifications.create(s, oid, "account_status", title, body, path="/login"))
        await audit.record(
            s,
            actor_id=admin.id,
            actor_role=admin.role,
            action="user.status" if data.status and not data.role else "user.role",
            collection="users",
            document_id=oid,
            summary=f"{u['name']} · {before['role']}→{after['role']} · {before['status']}→{after['status']}",
            before={k: str(v) if isinstance(v, ObjectId) else v for k, v in before.items()},
            after={
                **{k: str(v) if isinstance(v, ObjectId) else v for k, v in after.items()},
                "bookingsCancelled": cancelled["n"],
            },
            ip=ip,
        )

    await run_txn(work)
    await notifications.deliver(ids)
    u = await C.users().find_one({"_id": oid})
    assert u is not None
    clubs = (
        {c["_id"]: c["name"] async for c in C.clubs().find({"_id": u.get("clubId")}, {"name": 1})}
        if u.get("clubId")
        else {}
    )
    return {**await _user_row(u, clubs), "bookingsCancelled": cancelled["n"]}


# ---------- reviews (BR-83) ----------


async def list_reported(cursor: str | None) -> dict[str, Any]:
    query = {**_page(cursor), "status": "visible", "reportCount": {"$gt": 0}}
    docs = [r async for r in C.reviews().find(query).sort("_id", -1).limit(PAGE + 1)]
    more = len(docs) > PAGE
    docs = docs[:PAGE]
    clubs = {
        c["_id"]: c async for c in C.clubs().find({"_id": {"$in": [r["clubId"] for r in docs]}}, {"name": 1, "slug": 1})
    }
    users = {
        u["_id"]: u
        async for u in C.users().find({"_id": {"$in": [r["userId"] for r in docs]}}, {"name": 1, "status": 1})
    }
    items = []
    for r in docs:
        counts: dict[str, int] = {}
        for rep in r.get("reports") or []:
            counts[rep["reason"]] = counts.get(rep["reason"], 0) + 1
        top = max(counts, key=lambda k: counts[k]) if counts else "other"
        author = users.get(r["userId"])
        items.append(
            {
                "id": str(r["_id"]),
                "club": {
                    "name": clubs.get(r["clubId"], {}).get("name", ""),
                    "slug": clubs.get(r["clubId"], {}).get("slug", ""),
                },
                "author": "Former player" if not author or author.get("status") == "deleted" else author["name"],
                "rating": r["rating"],
                "comment": r.get("comment") or "",
                "reportCount": r.get("reportCount", 0),
                "topReason": top,
                "topReasonLabel": REPORT_TEXT.get(top, top),
                "reasons": counts,
                "notes": [rep["note"] for rep in r.get("reports") or [] if rep.get("note")][:5],
                "createdAt": iso_z(r["createdAt"]),
            }
        )
    return {"items": items, "nextCursor": str(docs[-1]["_id"]) if more else None}


async def moderate(admin: CurrentUser, review_id: str, action: str, ip: str | None) -> dict[str, Any]:
    """Remove (soft delete, rating recalculated, author notified) or Keep (reports cleared)."""
    oid = _oid(review_id)
    ids: list[ObjectId] = []

    async def work(s: Session) -> None:
        ids.clear()
        r = await C.reviews().find_one({"_id": oid, "status": "visible"}, session=s)
        if not r:
            raise AppError("NOT_FOUND", "That review doesn't exist or was already removed.", 404)
        now = utcnow()
        club = await C.clubs().find_one({"_id": r["clubId"]}, {"name": 1}, session=s) or {}
        if action == "remove":
            await C.reviews().update_one(
                {"_id": oid, "status": "visible"},
                {"$set": {"status": "removed", "removedBy": admin.id, "updatedAt": now}},
                session=s,
            )
            await C.clubs().update_one(
                {"_id": r["clubId"]}, {"$inc": {"ratingSum": -r["rating"], "ratingCount": -1}}, session=s
            )
            ids.append(
                await notifications.create(
                    s,
                    r["userId"],
                    "review_removed",
                    "Your review was removed",
                    f"Your review of {club.get('name', 'the club')} broke the review rules and was removed.",
                )
            )
        else:
            await C.reviews().update_one(
                {"_id": oid}, {"$set": {"reports": [], "reportCount": 0, "updatedAt": now}}, session=s
            )
        await audit.record(
            s,
            actor_id=admin.id,
            actor_role=admin.role,
            action=f"review.{action}",
            collection="reviews",
            document_id=oid,
            summary=f"{club.get('name', '')} · {r['rating']}★ · {r.get('reportCount', 0)} reports",
            before={"status": "visible", "reportCount": r.get("reportCount", 0)},
            after={"status": "removed" if action == "remove" else "visible", "reportCount": 0},
            ip=ip,
        )

    await run_txn(work)
    await notifications.deliver(ids)
    return {"id": review_id, "action": action}


# ---------- audit log (BR-102) ----------


async def list_audit(
    actor: str | None,
    action: str | None,
    collection: str | None,
    from_: str | None,
    to: str | None,
    cursor: str | None,
) -> dict[str, Any]:
    query: dict[str, Any] = _page(cursor)
    if actor:
        actor = actor.strip()
        if actor == "system":
            query["actorId"] = "system"
        elif re.fullmatch(r"[0-9a-f]{24}", actor):
            query["actorId"] = ObjectId(actor)
        else:
            rx = {"$regex": re.escape(actor[:60]), "$options": "i"}
            found = [
                u["_id"]
                async for u in C.users()
                .find({"$or": [{"name": rx}, {"email": rx}, {"username": rx}]}, {"_id": 1})
                .limit(50)
            ]
            query["actorId"] = {"$in": found}
    if action:
        query["action"] = {"$regex": "^" + re.escape(action.strip()[:60])}
    if collection:
        query["collection"] = collection.strip()[:40]
    try:
        if from_:
            query.setdefault("timestamp", {})["$gte"] = local_midnight_utc(parse_ymd(from_))
        if to:
            query.setdefault("timestamp", {})["$lt"] = local_midnight_utc(parse_ymd(to)) + timedelta(days=1)
    except ValueError as exc:
        raise AppError("VALIDATION_ERROR", "Dates are YYYY-MM-DD.", 422) from exc
    docs = [d async for d in C.audit_logs().find(query).sort("_id", -1).limit(PAGE * 2 + 1)]
    more = len(docs) > PAGE * 2
    docs = docs[: PAGE * 2]
    actor_ids = [d["actorId"] for d in docs if isinstance(d.get("actorId"), ObjectId)]
    names = {u["_id"]: u["name"] async for u in C.users().find({"_id": {"$in": actor_ids}}, {"name": 1})}
    return {
        "items": [
            {
                "id": str(d["_id"]),
                "time": iso_z(d["timestamp"]) if isinstance(d.get("timestamp"), datetime) else None,
                "actor": {
                    "id": str(d["actorId"]),
                    "name": "System" if d["actorId"] == "system" else names.get(d["actorId"], "Unknown"),
                    "role": d.get("actorRole"),
                },
                "action": d["action"],
                "collection": d.get("collection"),
                "documentId": str(d["documentId"]) if d.get("documentId") is not None else None,
                "summary": d.get("summary"),
                "before": _jsonable(redact(d.get("before"))),
                "after": _jsonable(redact(d.get("after"))),
                "ip": d.get("ip"),
            }
            for d in docs
        ],
        "nextCursor": str(docs[-1]["_id"]) if more else None,
    }


def _jsonable(v: Any) -> Any:
    if isinstance(v, dict):
        return {k: _jsonable(x) for k, x in v.items()}
    if isinstance(v, list):
        return [_jsonable(x) for x in v]
    if isinstance(v, ObjectId):
        return str(v)
    if isinstance(v, datetime):
        return iso_z(v)
    if hasattr(v, "to_decimal"):
        return str(v.to_decimal())
    return v


async def admin_cancel(admin: CurrentUser, booking_id: str, reason: str, ip: str | None) -> dict[str, Any]:
    from app.services.cancellation import cancel

    r = await cancel(_oid(booking_id), admin, reason=reason, ip=ip, as_club=True)
    return {"id": booking_id, "late": r.late, "refundedFils": r.refunded, "waitlistNotified": r.waitlist_notified}
