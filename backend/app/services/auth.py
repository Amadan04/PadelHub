"""Registration, login, sessions, email verification and password reset (UC1, FR01-FR02)."""

import asyncio
import re
from dataclasses import dataclass
from datetime import timedelta
from typing import Any

from bson import ObjectId
from pymongo.errors import DuplicateKeyError

from app.core.config import get_settings
from app.core.errors import AppError
from app.core.money import to_d128
from app.core.passwords import password_problem
from app.core.security import (
    create_access_token,
    dummy_hash,
    hash_password,
    new_token,
    sha256,
    verify_password,
)
from app.core.time import utcnow
from app.db import collections as C
from app.db.transactions import Session, run_txn
from app.models.auth import RegisterIn
from app.services import audit, email, templates

VERIFY_TTL = timedelta(hours=24)
RESET_TTL = timedelta(minutes=30)

DUPLICATE_FIELDS = {"uniq_email": "email", "uniq_username": "username", "uniq_phone": "phone"}
DUPLICATE_MESSAGES = {
    "email": "That email is already registered. Log in instead?",
    "username": "That username is taken. Try another one.",
    "phone": "That mobile number is already registered.",
}


@dataclass
class Issued:
    user: dict[str, Any]
    access_token: str
    refresh_token: str


def slugify(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return slug[:60] or "club"


async def unique_slug(name: str, session: Session | None = None) -> str:
    base = slugify(name)
    slug, n = base, 2
    while await C.clubs().find_one({"slug": slug}, {"_id": 1}, session=session):
        slug, n = f"{base}-{n}", n + 1
    return slug


def default_club_setup() -> dict[str, Any]:
    """Starting schedule and prices for a new club (provisional, see spec/00-decisions.md P-01)."""
    return {
        "weeklySchedule": [
            {"day": d, "closed": False, "open": "08:00", "close": "23:30", "firstSlot": "08:00"} for d in range(7)
        ],
        "specialSchedules": [],
        "priceBands": [{"days": list(range(7)), "from": "08:00", "price": to_d128(10000)}],
        "cancellationDeadlineHours": 6,
        "bookingHorizonDays": 14,
    }


def duplicate_error(exc: DuplicateKeyError) -> AppError:
    text = str(exc)
    for index, field in DUPLICATE_FIELDS.items():
        if index in text:
            return AppError("DUPLICATE", DUPLICATE_MESSAGES[field], 409, {"field": field})
    return AppError("DUPLICATE", "That already exists.", 409)


async def create_session(user_id: ObjectId, *, family: str | None, user_agent: str | None, ip: str | None) -> str:
    raw = new_token(32)
    now = utcnow()
    await C.sessions().insert_one(
        {
            "userId": user_id,
            "refreshTokenHash": sha256(raw),
            "family": family or new_token(12),
            "createdAt": now,
            "expiresAt": now + timedelta(days=get_settings().refresh_token_days),
            "revokedAt": None,
            "replacedBy": None,
            "userAgent": (user_agent or "")[:300] or None,
            "ip": ip,
        }
    )
    return raw


async def issue(user: dict[str, Any], *, user_agent: str | None, ip: str | None) -> Issued:
    refresh = await create_session(user["_id"], family=None, user_agent=user_agent, ip=ip)
    return Issued(user, create_access_token(user), refresh)


async def _create_token(
    kind: str, ttl: timedelta, *, user_id: ObjectId | None = None, email_addr: str | None = None, **extra: Any
) -> str:
    raw = new_token(32)
    now = utcnow()
    await C.tokens().insert_one(
        {
            "type": kind,
            "tokenHash": sha256(raw),
            "userId": user_id,
            "email": email_addr,
            "bookingId": extra.get("bookingId"),
            "playerIndex": extra.get("playerIndex"),
            "expiresAt": now + ttl,
            "usedAt": None,
            "createdAt": now,
        }
    )
    return raw


async def _consume_token(kind: str, raw: str) -> dict[str, Any]:
    now = utcnow()
    doc = await C.tokens().find_one_and_update(
        {"tokenHash": sha256(raw), "type": kind, "usedAt": None, "expiresAt": {"$gt": now}},
        {"$set": {"usedAt": now}},
    )
    if not doc:
        raise AppError("LINK_EXPIRED", "This link has expired or was already used.", 410)
    return doc


async def send_verification(user: dict[str, Any]) -> None:
    raw = await _create_token("verify_email", VERIFY_TTL, user_id=user["_id"])
    subject, text, html = templates.verify_email(user["name"].split()[0], raw)
    await email.send_email(user["email"], subject, text, html)


async def register(data: RegisterIn, *, user_agent: str | None, ip: str | None) -> Issued:
    problem = password_problem(data.password, data.username, str(data.email))
    if problem:
        raise AppError("VALIDATION_ERROR", problem, 422, {"fields": [{"field": "password", "message": problem}]})
    now = utcnow()
    user: dict[str, Any] = {
        "_id": ObjectId(),
        "name": data.name,
        "username": data.username,
        "email": data.email.lower(),
        "emailVerified": False,
        "phone": data.phone,
        "passwordHash": await asyncio.to_thread(hash_password, data.password),
        "role": data.role,
        "clubId": None,
        "status": "active",
        "failedLogins": 0,
        "lockUntil": None,
        "tokenVersion": 0,
        "prefs": {"emailNotifications": True, "reduceMotion": None},
        "createdAt": now,
        "updatedAt": None,
    }

    async def work(s: Session) -> None:
        if data.role == "club_manager" and data.club:
            club_id = ObjectId()
            user["clubId"] = club_id
            await C.users().insert_one(user, session=s)
            club = {
                "_id": club_id,
                "name": data.club.name,
                "slug": await unique_slug(data.club.name, s),
                "governorate": data.club.governorate,
                "area": data.club.area,
                "address": data.club.address,
                "location": None,
                "contact": {"phone": data.club.contactPhone, "email": user["email"]},
                "crNumber": data.club.crNumber,
                "amenities": [],
                "photos": [],
                **default_club_setup(),
                "status": "pending",
                "rejection": None,
                "ratingSum": 0,
                "ratingCount": 0,
                "managerIds": [user["_id"]],
                "version": 1,
                "createdAt": now,
                "updatedAt": None,
                "approvedAt": None,
            }
            await C.clubs().insert_one(club, session=s)
            await audit.record(
                s,
                actor_id=user["_id"],
                actor_role=data.role,
                action="club.create",
                collection="clubs",
                document_id=club_id,
                summary=club["name"],
                after={"name": club["name"], "status": "pending"},
                ip=ip,
            )
        else:
            await C.users().insert_one(user, session=s)
        await audit.record(
            s,
            actor_id=user["_id"],
            actor_role=data.role,
            action="user.register",
            collection="users",
            document_id=user["_id"],
            summary=user["username"],
            after={
                "name": user["name"],
                "email": user["email"],
                "role": user["role"],
                "phone": user["phone"],
            },
            ip=ip,
        )

    try:
        await run_txn(work)
    except DuplicateKeyError as exc:
        raise duplicate_error(exc) from exc
    await send_verification(user)
    if data.inviteToken and data.role == "player":
        from app.services import invitations

        await invitations.attach_invite_token(data.inviteToken, user)
    return await issue(user, user_agent=user_agent, ip=ip)


async def find_by_identifier(identifier: str) -> dict[str, Any] | None:
    ident = identifier.strip().lower()
    field = "email" if "@" in ident else "username"
    return await C.users().find_one({field: ident, "status": {"$ne": "deleted"}})


MAX_FAILED_LOGINS = 5
LOCKOUT = timedelta(minutes=15)


async def on_login_failure(user: dict[str, Any]) -> None:
    """D12: 5 failures in a row lock the account for 15 minutes (atomic counter, safe in parallel)."""
    updated = await C.users().find_one_and_update(
        {"_id": user["_id"]}, {"$inc": {"failedLogins": 1}}, return_document=True
    )
    if updated and updated["failedLogins"] >= MAX_FAILED_LOGINS:
        until = utcnow() + LOCKOUT
        await C.users().update_one({"_id": user["_id"]}, {"$set": {"lockUntil": until, "failedLogins": 0}})
        raise AppError(
            "ACCOUNT_LOCKED",
            "Too many attempts. Try again in 15 minutes.",
            423,
            {"until": until.isoformat()},
        )


async def check_login_allowed(user: dict[str, Any]) -> None:
    lock = user.get("lockUntil")
    if lock and lock > utcnow():
        raise AppError("ACCOUNT_LOCKED", "Too many attempts. Try again later.", 423, {"until": lock.isoformat()})


async def on_login_success(user: dict[str, Any]) -> None:
    if user.get("failedLogins") or user.get("lockUntil"):
        await C.users().update_one({"_id": user["_id"]}, {"$set": {"failedLogins": 0, "lockUntil": None}})


async def login(identifier: str, password: str, *, user_agent: str | None, ip: str | None) -> Issued:
    user = await find_by_identifier(identifier)
    bad = AppError("INVALID_CREDENTIALS", "Email/username or password is incorrect.", 401)
    if not user:
        await asyncio.to_thread(verify_password, password, dummy_hash())
        raise bad
    await check_login_allowed(user)
    if not await asyncio.to_thread(verify_password, password, user["passwordHash"]):
        await on_login_failure(user)
        raise bad
    if user["status"] != "active":
        raise AppError("ACCOUNT_DEACTIVATED", "This account is deactivated. Contact PadelHub support.", 403)
    await on_login_success(user)
    return await issue(user, user_agent=user_agent, ip=ip)


async def refresh(raw: str | None, *, user_agent: str | None, ip: str | None) -> Issued:
    if not raw:
        raise AppError("UNAUTHENTICATED", "Please log in.", 401)
    now = utcnow()
    sess = await C.sessions().find_one({"refreshTokenHash": sha256(raw)})
    if not sess:
        raise AppError("UNAUTHENTICATED", "Please log in.", 401)
    if sess.get("revokedAt") is not None:
        await on_refresh_reuse(sess)
        raise AppError("UNAUTHENTICATED", "Please log in.", 401)
    if sess["expiresAt"] <= now:
        raise AppError("UNAUTHENTICATED", "Your session expired. Please log in again.", 401)
    user = await C.users().find_one({"_id": sess["userId"]})
    if not user or user["status"] != "active":
        raise AppError("UNAUTHENTICATED", "Please log in.", 401)
    new_raw = await create_session(user["_id"], family=sess["family"], user_agent=user_agent, ip=ip)
    rotated = await C.sessions().update_one(
        {"_id": sess["_id"], "revokedAt": None}, {"$set": {"revokedAt": now, "replacedBy": sha256(new_raw)}}
    )
    if rotated.modified_count == 0:  # a parallel refresh won the race; treat as reuse
        await C.sessions().delete_one({"refreshTokenHash": sha256(new_raw)})
        raise AppError("UNAUTHENTICATED", "Please log in.", 401)
    return Issued(user, create_access_token(user), new_raw)


async def on_refresh_reuse(sess: dict[str, Any]) -> None:
    """A rotated refresh token was presented again: assume theft and revoke the whole family."""
    await C.sessions().update_many({"family": sess["family"], "revokedAt": None}, {"$set": {"revokedAt": utcnow()}})


async def revoke_all_sessions(user_id: ObjectId, session: Session | None = None) -> None:
    await C.sessions().update_many(
        {"userId": user_id, "revokedAt": None}, {"$set": {"revokedAt": utcnow()}}, session=session
    )


async def logout(raw: str | None) -> None:
    if raw:
        await C.sessions().update_one(
            {"refreshTokenHash": sha256(raw), "revokedAt": None}, {"$set": {"revokedAt": utcnow()}}
        )


async def verify_email(raw: str) -> dict[str, Any]:
    tok = await _consume_token("verify_email", raw)
    user = await C.users().find_one_and_update(
        {"_id": tok["userId"]}, {"$set": {"emailVerified": True, "updatedAt": utcnow()}}, return_document=True
    )
    if not user:
        raise AppError("LINK_EXPIRED", "This link has expired or was already used.", 410)
    return user


async def forgot_password(email_addr: str) -> None:
    user = await C.users().find_one({"email": email_addr.lower(), "status": "active"})
    if not user:
        return
    raw = await _create_token("reset_password", RESET_TTL, user_id=user["_id"])
    subject, text, html = templates.reset_password(user["name"].split()[0], raw)
    await email.send_email(user["email"], subject, text, html)


async def reset_password(raw: str, password: str, *, ip: str | None) -> None:
    problem = password_problem(password)
    if problem:
        raise AppError("VALIDATION_ERROR", problem, 422, {"fields": [{"field": "password", "message": problem}]})
    tok = await _consume_token("reset_password", raw)
    now = utcnow()
    new_hash = await asyncio.to_thread(hash_password, password)

    async def work(s: Session) -> None:
        await C.users().update_one(
            {"_id": tok["userId"]},
            {
                "$set": {"passwordHash": new_hash, "failedLogins": 0, "lockUntil": None, "updatedAt": now},
                "$inc": {"tokenVersion": 1},
            },
            session=s,
        )
        await C.sessions().update_many(
            {"userId": tok["userId"], "revokedAt": None}, {"$set": {"revokedAt": now}}, session=s
        )
        await audit.record(
            s,
            actor_id=tok["userId"],
            actor_role="player",
            action="user.password_reset",
            collection="users",
            document_id=tok["userId"],
            ip=ip,
        )

    await run_txn(work)
