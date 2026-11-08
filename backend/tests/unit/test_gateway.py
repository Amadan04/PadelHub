from datetime import timedelta

import pytest
import time_machine
from bson import ObjectId

from app.core.errors import AppError
from app.core.time import utcnow
from app.payments import gateway

OWNER = ObjectId()


def tok(number: str = "4242 4242 4242 4242", **over: object) -> gateway.CardToken:
    args: dict[str, object] = {"number": number, "exp_month": 12, "exp_year": 30, "cvc": "123", "name": "H H"}
    args.update(over)
    return gateway.tokenize(owner=OWNER, **args)  # type: ignore[arg-type]


def test_luhn_and_brand() -> None:
    assert gateway.luhn_ok("4242424242424242")
    assert gateway.luhn_ok("4000000000000002")
    assert not gateway.luhn_ok("4242424242424241")
    assert gateway.brand_of("4242424242424242") == "visa"
    assert gateway.brand_of("5555555555554444") == "mastercard"
    assert gateway.brand_of("378282246310005") == "amex"


def test_test_card_is_approved() -> None:
    t = tok()
    assert t.last4 == "4242"
    assert t.brand == "visa"
    assert "4242424242424242" not in t.token
    c = gateway.charge(t.token, 3500, OWNER)
    assert c.ref.startswith("sim_ch_")
    assert c.amount == 3500
    assert gateway.refund(c.ref, 3500).startswith("sim_re_")


def test_other_valid_cards_are_declined() -> None:
    t = tok("4000 0000 0000 0002")
    with pytest.raises(AppError) as e:
        gateway.charge(t.token, 1000, OWNER)
    assert e.value.code == "CARD_DECLINED"
    assert e.value.status == 402


@pytest.mark.parametrize(
    ("over", "field"),
    [
        ({"number": "4242424242424241"}, "number"),
        ({"exp_month": 1, "exp_year": 20}, "expiry"),
        ({"exp_month": 13}, "expiry"),
        ({"cvc": "12"}, "cvc"),
        ({"name": "  "}, "name"),
    ],
)
def test_validation_errors(over: dict[str, object], field: str) -> None:
    with pytest.raises(AppError) as e:
        tok(**over)  # type: ignore[arg-type]
    assert e.value.code == "CARD_INVALID"
    assert e.value.details["fields"][0]["field"] == field


def test_token_bound_to_owner_and_expires() -> None:
    t = tok()
    with pytest.raises(AppError):
        gateway.charge(t.token, 100, ObjectId())
    with time_machine.travel(utcnow() + timedelta(minutes=11), tick=False), pytest.raises(AppError):
        gateway.charge(t.token, 100, OWNER)


def test_tampered_token_rejected() -> None:
    t = tok("4000 0000 0000 0002")
    payload, sig = t.token[len("sim_tok_") :].split(".")
    forged = "sim_tok_" + payload[:-2] + "xx." + sig
    with pytest.raises(AppError) as e:
        gateway.charge(forged, 100, OWNER)
    assert e.value.code == "CARD_INVALID"
