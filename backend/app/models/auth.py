from datetime import datetime
from typing import Literal

from pydantic import EmailStr, Field, model_validator

from app.models.common import In, Name, Out, Phone, Username

Governorate = Literal["Capital", "Muharraq", "Northern", "Southern"]


class ClubRegisterIn(In):
    name: str = Field(min_length=2, max_length=80)
    governorate: Governorate
    area: str = Field(min_length=1, max_length=60)
    address: str = Field(min_length=1, max_length=200)
    contactPhone: Phone
    crNumber: str = Field(min_length=1, max_length=40)


class RegisterIn(In):
    role: Literal["player", "club_manager"]
    name: Name
    username: Username
    email: EmailStr
    phone: Phone
    password: str = Field(min_length=8, max_length=128)
    acceptTerms: bool = True
    club: ClubRegisterIn | None = None
    inviteToken: str | None = Field(default=None, max_length=100)

    @model_validator(mode="after")
    def _club_for_managers(self) -> "RegisterIn":
        if self.role == "club_manager" and self.club is None:
            raise ValueError("Club details are required for club managers.")
        if self.role == "player" and self.club is not None:
            raise ValueError("Only club managers register a club.")
        if not self.acceptTerms:
            raise ValueError("Please accept the terms and privacy notice.")
        return self


class LoginIn(In):
    identifier: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=128)


class TokenIn(In):
    token: str = Field(min_length=10, max_length=200)


class ForgotIn(In):
    email: EmailStr


class ResetIn(In):
    token: str = Field(min_length=10, max_length=200)
    password: str = Field(min_length=8, max_length=128)


class ClubSummary(Out):
    id: str
    name: str
    slug: str
    status: str


class UserOut(Out):
    id: str
    name: str
    username: str
    email: str
    phone: str | None
    role: str
    status: str
    emailVerified: bool
    clubId: str | None
    club: ClubSummary | None = None
    initials: str
    prefs: dict[str, bool | None]
    # when the profile picture last changed (null: none); clients load it from GET /me/avatar
    avatarUpdatedAt: datetime | None = None


class AuthOut(Out):
    user: UserOut
    accessToken: str
