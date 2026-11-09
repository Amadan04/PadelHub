"""Shared Pydantic bases: every request model forbids extra keys and trims strings (spec/09-security.md)."""

import re
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, StringConstraints


class In(BaseModel):
    """Request body base."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, strict=False)


class Out(BaseModel):
    """Response base."""

    model_config = ConfigDict(extra="ignore")


def _phone(v: str) -> str:
    digits = re.sub(r"[\s-]", "", v)
    if digits.startswith("00973"):
        digits = "+" + digits[2:]
    if not digits.startswith("+973"):
        digits = "+973" + digits
    if not re.fullmatch(r"\+973[361]\d{7}", digits):
        raise ValueError("Enter a Bahraini mobile: 8 digits starting with 3, 6 or 1.")
    return digits


def _username(v: str) -> str:
    v = v.lower()
    if not re.fullmatch(r"[a-z0-9_.]{3,20}", v):
        raise ValueError("Use 3 to 20 characters: letters, numbers, dots and underscores.")
    return v


Phone = Annotated[str, StringConstraints(max_length=20), AfterValidator(_phone)]
Username = Annotated[str, StringConstraints(max_length=20), AfterValidator(_username)]
Name = Annotated[str, StringConstraints(min_length=2, max_length=60)]
HHMM = Annotated[str, StringConstraints(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")]
YMD = Annotated[str, StringConstraints(pattern=r"^\d{4}-\d{2}-\d{2}$")]
ObjectIdStr = Annotated[str, StringConstraints(pattern=r"^[0-9a-f]{24}$")]
Money = Annotated[str, StringConstraints(pattern=r"^\d{1,4}(\.\d{1,3})?$")]
