"""Password policy (BR-110, provisional decision P-26): 8 to 128 characters, at least one letter and one
digit, not one of the most common passwords, and not containing the account's own username or email name. The
frontend shows the same rules as a checklist with a strength bar (frontend/src/lib/password.ts); this module is
the authority."""

import re

COMMON = frozenset(
    [
        "123456",
        "123456789",
        "12345678",
        "password",
        "qwerty123",
        "qwerty",
        "1234567890",
        "1234567",
        "111111",
        "123123",
        "abc123",
        "password1",
        "iloveyou",
        "000000",
        "qwertyuiop",
        "123321",
        "password123",
        "1q2w3e4r",
        "654321",
        "666666",
        "987654321",
        "123qwe",
        "112233",
        "asdfghjkl",
        "zxcvbnm",
        "1qaz2wsx",
        "qwerty1",
        "a1b2c3d4",
        "sunshine",
        "princess",
        "football",
        "welcome",
        "monkey",
        "dragon",
        "letmein",
        "master",
        "shadow",
        "superman",
        "baseball",
        "trustno1",
        "passw0rd",
        "starwars",
        "computer",
        "michelle",
        "jessica",
        "charlie",
        "bahrain123",
        "manama123",
        "padel123",
        "padelhub",
        "padelhub123",
        "admin123",
        "administrator",
        "changeme",
        "11111111",
        "88888888",
        "12341234",
        "00000000",
        "qwer1234",
        "asdf1234",
        "abcd1234",
        "iloveyou1",
        "password!",
        "welcome1",
        "11223344",
        "55555555",
        "99999999",
        "aaaaaaaa",
    ]
)


def _personal_parts(personal: tuple[str, ...]) -> list[str]:
    """Username and the part of the email before @ (4+ characters, so short names don't block real words)."""
    parts = []
    for p in personal:
        p = p.strip().lower().split("@", 1)[0]
        if len(p) >= 4:
            parts.append(p)
    return parts


def password_problem(password: str, *personal: str) -> str | None:
    """The first rule the password breaks, as a message for the user, or None if it passes.
    `personal` takes the username and email when they're known (sign-up, change password)."""
    if len(password) < 8:
        return "Use at least 8 characters."
    if len(password) > 128:
        return "Use at most 128 characters."
    if not re.search(r"[A-Za-z]", password) or not re.search(r"\d", password):
        return "Use at least one letter and one number."
    low = password.lower()
    if low in COMMON:
        return "That password is too common. Pick something harder to guess."
    if any(p in low for p in _personal_parts(personal)):
        return "Don't use your username or email in your password."
    return None
