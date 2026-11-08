"""Helpers to create users and log in during integration tests."""

from typing import Any

from bson import ObjectId
from httpx import AsyncClient

from app.core.security import create_access_token
from app.core.time import utcnow
from app.db import collections as C

_n = 0
# bcrypt("court-time-90") computed once; quick users skip the slow hashing.
QUICK_HASH = "$2b$04$rnJmLDW3/v/VkhfqRNTeoOZySoAFZXWVbDlm7LoiV6ug10t3PREVi"


def _next() -> int:
    global _n
    _n += 1
    return _n


def player_payload(**over: Any) -> dict[str, Any]:
    n = _next()
    base = {
        "role": "player",
        "name": f"Test Player {n}",
        "username": f"player{n}",
        "email": f"player{n}@example.com",
        "phone": f"+9733{n:07d}",
        "password": "court-time-90",
    }
    base.update(over)
    return base


def manager_payload(**over: Any) -> dict[str, Any]:
    n = _next()
    base = player_payload(
        role="club_manager", username=f"manager{n}", email=f"manager{n}@example.com", phone=f"+9736{n:07d}"
    )
    base["club"] = {
        "name": f"Test Club {n}",
        "governorate": "Capital",
        "area": "Seef",
        "address": "Road 1, Seef",
        "contactPhone": f"+9731{n:07d}",
        "crNumber": f"CR-{n}",
    }
    base.update(over)
    return base


async def register(
    api: AsyncClient, payload: dict[str, Any] | None = None, verified: bool = True
) -> dict[str, Any]:
    payload = payload or player_payload()
    r = await api.post("/api/v1/auth/register", json=payload)
    assert r.status_code == 201, r.text
    body = r.json()
    if verified:
        await C.users().update_one({"email": payload["email"]}, {"$set": {"emailVerified": True}})
    return {"token": body["accessToken"], "user": body["user"], "payload": payload, "id": body["user"]["id"]}


async def quick_user(
    *, role: str = "player", name: str | None = None, verified: bool = True, club_id: ObjectId | None = None
) -> dict[str, Any]:
    """Insert a user directly (no bcrypt, no HTTP) and return a valid access token."""
    n = _next()
    doc = {
        "_id": ObjectId(),
        "name": name or f"Quick User {n}",
        "username": f"quick{n}",
        "email": f"quick{n}@example.com",
        "emailVerified": verified,
        "phone": f"+9733{9000000 + n:07d}",
        "passwordHash": QUICK_HASH,
        "role": role,
        "clubId": club_id,
        "status": "active",
        "failedLogins": 0,
        "lockUntil": None,
        "tokenVersion": 0,
        "prefs": {"emailNotifications": True, "reduceMotion": None},
        "createdAt": utcnow(),
        "updatedAt": None,
    }
    await C.users().insert_one(doc)
    return {"id": str(doc["_id"]), "oid": doc["_id"], "token": create_access_token(doc), "doc": doc}


def auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}
