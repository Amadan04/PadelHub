"""Passwords (bcrypt), access tokens (JWT HS256) and opaque random tokens (spec/09-security.md)."""

import hashlib
import secrets
from datetime import timedelta
from functools import lru_cache
from typing import Any

import bcrypt
import jwt

from app.core.config import get_settings
from app.core.time import utcnow

BCRYPT_ROUNDS = 12
JWT_ALG = "HS256"


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode()[:72], bcrypt.gensalt(BCRYPT_ROUNDS)).decode()


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode()[:72], hashed.encode())
    except ValueError:
        return False


@lru_cache(maxsize=1)
def dummy_hash() -> str:
    """A real hash, so a login for an unknown user takes as long as a wrong password (no timing leak)."""
    return hash_password(new_token())


def new_token(nbytes: int = 32) -> str:
    """URL-safe random token (256 bits by default)."""
    return secrets.token_urlsafe(nbytes)


def sha256(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def create_access_token(user: dict[str, Any]) -> str:
    s = get_settings()
    now = utcnow()
    claims = {
        "sub": str(user["_id"]),
        "role": user["role"],
        "clubId": str(user["clubId"]) if user.get("clubId") else None,
        "ver": int(user.get("tokenVersion", 0)),
        "iat": now,
        "exp": now + timedelta(minutes=s.access_token_minutes),
        "jti": secrets.token_hex(8),
    }
    return jwt.encode(claims, s.jwt_secret, algorithm=JWT_ALG)


def decode_access_token(token: str) -> dict[str, Any]:
    """Raises jwt.ExpiredSignatureError / jwt.InvalidTokenError."""
    return jwt.decode(
        token, get_settings().jwt_secret, algorithms=[JWT_ALG], options={"require": ["exp", "sub"]}
    )
