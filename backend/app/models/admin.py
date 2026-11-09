from typing import Literal

from pydantic import Field, model_validator

from app.models.common import In

RejectReason = Literal["missing_cr", "address_unclear", "duplicate", "other"]


class RejectIn(In):
    reasonCode: RejectReason
    note: str | None = Field(default=None, max_length=300)

    @model_validator(mode="after")
    def _note(self) -> "RejectIn":
        if self.reasonCode == "other" and not (self.note or "").strip():
            raise ValueError("Add a note when the reason is Other.")
        return self


class SuspendIn(In):
    reason: str = Field(min_length=2, max_length=200)


class UserPatchIn(In):
    role: Literal["player", "club_manager", "admin"] | None = None
    clubId: str | None = Field(default=None, pattern=r"^[0-9a-f]{24}$")
    status: Literal["active", "deactivated"] | None = None

    @model_validator(mode="after")
    def _something(self) -> "UserPatchIn":
        if self.role is None and self.status is None:
            raise ValueError("Nothing to change.")
        if self.role == "club_manager" and not self.clubId:
            raise ValueError("Choose the club this manager runs.")
        return self


class AdminCancelIn(In):
    reason: str = Field(min_length=2, max_length=200)
