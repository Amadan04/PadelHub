"""User helpers shared by auth, profile and admin."""

from typing import Any

from bson import ObjectId

from app.db import collections as C
from app.db.transactions import Session
from app.models.auth import ClubSummary, UserOut


def initials(name: str) -> str:
    parts = [p for p in name.replace("-", " ").split() if p]
    if not parts:
        return "?"
    if len(parts) == 1:
        return parts[0][:2].upper()
    return (parts[0][0] + parts[-1][0]).upper()


def first_name(name: str) -> str:
    return name.split()[0] if name.split() else name


async def user_out(user: dict[str, Any], session: Session | None = None) -> UserOut:
    club = None
    if user.get("clubId"):
        c = await C.clubs().find_one({"_id": user["clubId"]}, {"name": 1, "slug": 1, "status": 1}, session=session)
        if c:
            club = ClubSummary(id=str(c["_id"]), name=c["name"], slug=c["slug"], status=c["status"])
    return UserOut(
        id=str(user["_id"]),
        name=user["name"],
        username=user["username"],
        email=user["email"],
        phone=user.get("phone"),
        role=user["role"],
        status=user["status"],
        emailVerified=bool(user.get("emailVerified")),
        clubId=str(user["clubId"]) if user.get("clubId") else None,
        club=club,
        initials=initials(user["name"]),
        prefs=dict(user.get("prefs") or {"emailNotifications": True}),
        avatarUpdatedAt=user.get("avatarUpdatedAt"),
    )


async def get_user(user_id: ObjectId, session: Session | None = None) -> dict[str, Any] | None:
    return await C.users().find_one({"_id": user_id}, session=session)
