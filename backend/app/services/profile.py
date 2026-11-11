"""Profile, password and preferences for the signed-in user (FR24, Me screen)."""

import asyncio
from typing import Any

from pymongo.errors import DuplicateKeyError

from app.auth.deps import CurrentUser
from app.core.errors import AppError
from app.core.passwords import password_problem
from app.core.security import create_access_token, hash_password, verify_password
from app.core.time import utcnow
from app.db import collections as C
from app.db.transactions import Session, run_txn
from app.services import audit
from app.services.auth import Issued, create_session, duplicate_error, revoke_all_sessions


def _field_error(field: str, message: str, code: str = "VALIDATION_ERROR", status: int = 422) -> AppError:
    return AppError(code, message, status, {"fields": [{"field": field, "message": message}]})


async def update_profile(user: CurrentUser, changes: dict[str, Any], ip: str | None) -> dict[str, Any]:
    """name / username / phone; uniqueness is the index's job (DUPLICATE with the field)."""
    if not changes:
        return user.doc
    if "username" in changes:
        changes["username"] = changes["username"].lower()
    now = utcnow()

    async def txn(s: Session) -> dict[str, Any]:
        before = {k: user.doc.get(k) for k in changes}
        try:
            await C.users().update_one({"_id": user.id}, {"$set": {**changes, "updatedAt": now}}, session=s)
        except DuplicateKeyError as exc:
            raise duplicate_error(exc) from exc
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="user.profile_updated",
            collection="users",
            document_id=user.id,
            before=before,
            after=changes,
            ip=ip,
        )
        doc = await C.users().find_one({"_id": user.id}, session=s)
        assert doc is not None
        return doc

    return await run_txn(txn)


async def change_password(
    user: CurrentUser, current: str, new: str, *, user_agent: str | None, ip: str | None
) -> Issued:
    """Checks the current password, signs out every other device (sessions revoked, tokenVersion bumped) and
    issues a fresh session for this one."""
    ok = await asyncio.to_thread(verify_password, current, user.doc["passwordHash"])
    if not ok:
        raise _field_error("currentPassword", "That's not your current password.", "INVALID_CREDENTIALS", 400)
    problem = password_problem(new, user.doc.get("username", ""), user.doc.get("email", ""))
    if problem:
        raise _field_error("newPassword", problem)
    if current == new:
        raise _field_error("newPassword", "Pick a password you haven't used here.")
    new_hash = await asyncio.to_thread(hash_password, new)
    now = utcnow()

    async def txn(s: Session) -> None:
        await C.users().update_one(
            {"_id": user.id},
            {"$set": {"passwordHash": new_hash, "updatedAt": now}, "$inc": {"tokenVersion": 1}},
            session=s,
        )
        await revoke_all_sessions(user.id, s)
        await audit.record(
            s,
            actor_id=user.id,
            actor_role=user.role,
            action="user.password_changed",
            collection="users",
            document_id=user.id,
            ip=ip,
        )

    await run_txn(txn)
    doc = await C.users().find_one({"_id": user.id})
    assert doc is not None
    raw = await create_session(user.id, family=None, user_agent=user_agent, ip=ip)
    return Issued(doc, create_access_token(doc), raw)


async def update_prefs(user: CurrentUser, prefs: dict[str, Any]) -> dict[str, Any]:
    if prefs:
        await C.users().update_one(
            {"_id": user.id}, {"$set": {**{f"prefs.{k}": v for k, v in prefs.items()}, "updatedAt": utcnow()}}
        )
    doc = await C.users().find_one({"_id": user.id})
    assert doc is not None
    return doc
