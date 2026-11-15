"""Simulated card gateway (D1, BR-46). No real money moves.

- Only card 4242 4242 4242 4242 is approved (any future expiry, any CVC, any name).
- Any other number that passes the Luhn check is declined at charge time.
- Card number and CVC are validated once, then discarded. The returned token is an HMAC-signed payload
  holding only brand, last 4 digits, the approve flag, the owner and a 10-minute expiry.

The interface (tokenize / charge / refund) mirrors a real provider so it could be swapped later.
"""

import base64
import hashlib
import hmac
import json
import re
import secrets
from dataclasses import dataclass
from datetime import timedelta

from bson import ObjectId

from app.core.config import get_settings
from app.core.errors import AppError
from app.core.time import utcnow

APPROVED_CARD = "4242424242424242"
TOKEN_TTL = timedelta(minutes=10)


@dataclass(frozen=True)
class CardToken:
    token: str
    brand: str
    last4: str
    expires_at: str


@dataclass(frozen=True)
class Charge:
    ref: str
    brand: str
    last4: str
    amount: int


def luhn_ok(number: str) -> bool:
    total = 0
    for i, ch in enumerate(reversed(number)):
        d = int(ch)
        if i % 2 == 1:
            d *= 2
            if d > 9:
                d -= 9
        total += d
    return total % 10 == 0


def brand_of(number: str) -> str:
    if number.startswith("4"):
        return "visa"
    if re.match(r"^(5[1-5]|2[2-7])", number):
        return "mastercard"
    if re.match(r"^3[47]", number):
        return "amex"
    return "card"


def _invalid(field: str, message: str) -> AppError:
    return AppError("CARD_INVALID", message, 422, {"fields": [{"field": field, "message": message}]})


def _sign(payload: bytes) -> str:
    key = get_settings().card_token_secret.encode()
    return base64.urlsafe_b64encode(hmac.new(key, payload, hashlib.sha256).digest()).decode().rstrip("=")


def tokenize(*, number: str, exp_month: int, exp_year: int, cvc: str, name: str, owner: ObjectId) -> CardToken:
    digits = re.sub(r"[\s-]", "", number)
    if not re.fullmatch(r"\d{12,19}", digits) or not luhn_ok(digits):
        raise _invalid("number", "That card number isn't valid.")
    if exp_year < 100:
        exp_year += 2000
    now = utcnow()
    if not 1 <= exp_month <= 12 or (exp_year, exp_month) < (now.year, now.month) or exp_year > now.year + 20:
        raise _invalid("expiry", "That card has expired.")
    brand = brand_of(digits)
    if not re.fullmatch(r"\d{4}" if brand == "amex" else r"\d{3}", cvc):
        raise _invalid("cvc", "Check the security code.")
    if not name.strip():
        raise _invalid("name", "Enter the name on the card.")
    expires = now + TOKEN_TTL
    body = {
        "b": brand,
        "l": digits[-4:],
        "a": digits == APPROVED_CARD,
        "o": str(owner),
        "e": int(expires.timestamp()),
        "n": secrets.token_hex(6),
    }
    raw = json.dumps(body, separators=(",", ":")).encode()
    token = "sim_tok_" + base64.urlsafe_b64encode(raw).decode().rstrip("=") + "." + _sign(raw)
    return CardToken(token, brand, digits[-4:], expires.isoformat())


def _decode(token: str, owner: ObjectId) -> dict[str, object]:
    invalid = AppError("CARD_INVALID", "Your card details expired. Enter them again.", 422)
    if not token.startswith("sim_tok_") or "." not in token:
        raise invalid
    payload_b64, sig = token[len("sim_tok_") :].split(".", 1)
    try:
        raw = base64.urlsafe_b64decode(payload_b64 + "=" * (-len(payload_b64) % 4))
    except ValueError as exc:
        raise invalid from exc
    if not hmac.compare_digest(sig, _sign(raw)):
        raise invalid
    try:
        body: dict[str, object] = json.loads(raw)
    except ValueError as exc:
        raise invalid from exc
    if body.get("o") != str(owner) or int(str(body.get("e", 0))) < int(utcnow().timestamp()):
        raise AppError("CARD_INVALID", "Your card details expired. Enter them again.", 422)
    return body


def charge(token: str, amount: int, owner: ObjectId) -> Charge:
    """Deterministic and in-process. Call it through `ChargeOnce` from inside a transaction callback."""
    if amount <= 0:
        raise AppError("BAD_REQUEST", "Nothing to pay.", 400)
    body = _decode(token, owner)
    if not body.get("a"):
        raise AppError("CARD_DECLINED", "Your card was declined. Try another card.", 402)
    return Charge("sim_ch_" + secrets.token_hex(8), str(body["b"]), str(body["l"]), amount)


class ChargeOnce:
    """At most one card charge per request, even though the charge sits inside a transaction callback.

    The driver re-runs the whole callback on a TransientTransactionError (`with_transaction`), and a write
    conflict or a duplicate code re-runs it too. A real gateway would then take the money twice. This object
    lives outside the callback: the first run charges, a re-run for the same amount gets the same charge back
    (like a provider's idempotency key), and `void()` refunds it when the transaction finally fails, so a
    customer is never charged for a booking that doesn't exist (authorise, then capture by committing).
    """

    def __init__(self, token: str, owner: ObjectId) -> None:
        self.token = token
        self.owner = owner
        self.result: Charge | None = None

    def charge(self, amount: int) -> Charge:
        if self.result is not None:
            if self.result.amount == amount:
                return self.result
            self.void()  # the re-run computed a different amount (data changed): release the first charge
        self.result = charge(self.token, amount, self.owner)
        return self.result

    def void(self) -> None:
        if self.result is not None:
            refund(self.result.ref, self.result.amount)
            self.result = None


def refund(charge_ref: str, amount: int) -> str:
    if amount <= 0 or not charge_ref.startswith("sim_ch_"):
        raise AppError("BAD_REQUEST", "Nothing to refund.", 400)
    return "sim_re_" + secrets.token_hex(8)
