"""Authentication and authorization dependencies (FR03: deny by default).

Every route declares exactly one policy dependency: `public`, `logged_in`, `require_roles(...)`.
tests/integration/test_rbac_policy.py fails if a route has none.
"""

from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from typing import Any

import jwt
from bson import ObjectId
from fastapi import Depends, Request

from app.core.errors import AppError
from app.core.logging import user_id_var
from app.core.net import client_ip as client_ip  # re-exported for the routers
from app.core.security import decode_access_token
from app.db import collections as C

POLICY_ATTR = "__padelhub_policy__"


@dataclass(frozen=True)
class CurrentUser:
    id: ObjectId
    role: str
    club_id: ObjectId | None
    email_verified: bool
    name: str
    doc: dict[str, Any]

    @property
    def is_admin(self) -> bool:
        return self.role == "admin"


def _bearer(request: Request) -> str | None:
    header = request.headers.get("authorization", "")
    if header.lower().startswith("bearer "):
        return header[7:].strip() or None
    return None


async def _load_user(request: Request) -> CurrentUser | None:
    token = _bearer(request)
    if not token:
        return None
    try:
        claims = decode_access_token(token)
    except jwt.ExpiredSignatureError as exc:
        raise AppError("TOKEN_EXPIRED", "Your session expired. Please log in again.", 401) from exc
    except jwt.InvalidTokenError as exc:
        raise AppError("UNAUTHENTICATED", "Please log in.", 401) from exc
    try:
        uid = ObjectId(claims["sub"])
    except Exception as exc:
        raise AppError("UNAUTHENTICATED", "Please log in.", 401) from exc
    user = await C.users().find_one({"_id": uid})
    if not user:
        raise AppError("UNAUTHENTICATED", "Please log in.", 401)
    await check_token_still_valid(user, claims)
    user_id_var.set(str(uid))
    return CurrentUser(
        id=uid,
        role=user["role"],
        club_id=user.get("clubId"),
        email_verified=bool(user.get("emailVerified")),
        name=user["name"],
        doc=user,
    )


async def check_token_still_valid(user: dict[str, Any], claims: dict[str, Any]) -> None:
    """Reject tokens of users who are no longer active, and tokens issued before a role/status/password
    change (tokenVersion bump)."""
    if user.get("status") == "deleted":  # BR-112: gone, not "deactivated" (the app would say the wrong thing)
        raise AppError("UNAUTHENTICATED", "Please log in.", 401)
    if user.get("status") != "active":
        raise AppError("ACCOUNT_DEACTIVATED", "This account is deactivated.", 403)
    if int(claims.get("ver", -1)) != int(user.get("tokenVersion", 0)):
        raise AppError("TOKEN_EXPIRED", "Your session changed. Please log in again.", 401)


def _mark(fn: Callable[..., Awaitable[Any]], policy: str) -> Callable[..., Awaitable[Any]]:
    setattr(fn, POLICY_ATTR, policy)
    return fn


async def _public(request: Request) -> CurrentUser | None:
    """Anyone, logged in or not (the user is still resolved when a token is sent)."""
    try:
        return await _load_user(request)
    except AppError:
        return None


public = _mark(_public, "public")


async def _logged_in(request: Request) -> CurrentUser:
    user = await _load_user(request)
    if user is None:
        raise AppError("UNAUTHENTICATED", "Please log in.", 401)
    return user


logged_in = _mark(_logged_in, "logged_in")


def require_roles(*roles: str, verified: bool = False) -> Callable[..., Awaitable[CurrentUser]]:
    async def dep(user: CurrentUser = Depends(logged_in)) -> CurrentUser:
        if user.role not in roles:
            raise AppError("FORBIDDEN", "You don't have access to this.", 403)
        if verified and not user.email_verified:
            raise AppError("EMAIL_NOT_VERIFIED", "Verify your email to continue.", 403)
        return user

    return _mark(dep, "roles:" + ",".join(roles))


player = require_roles("player")
verified_player = require_roles("player", verified=True)
manager = require_roles("club_manager")
admin = require_roles("admin")
any_user = logged_in


def require_manager_club(user: CurrentUser) -> ObjectId:
    """Managers act only on their own club (token claim re-checked against the DB user)."""
    if user.role != "club_manager" or user.club_id is None:
        raise AppError("FORBIDDEN", "You don't manage a club.", 403)
    return user.club_id
