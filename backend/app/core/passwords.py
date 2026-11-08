"""Password policy (BR-110): at least 8 characters and not one of the most common passwords."""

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


def password_problem(password: str) -> str | None:
    if len(password) < 8:
        return "Use at least 8 characters."
    if len(password) > 128:
        return "Use at most 128 characters."
    if password.lower() in COMMON:
        return "That password is too common. Pick something harder to guess."
    return None
