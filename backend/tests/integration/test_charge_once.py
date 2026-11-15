"""A card is charged at most once per request, although the charge runs inside a transaction callback that the
driver re-runs on a TransientTransactionError (gateway.ChargeOnce). A charge from a run that finally rolled
back is refunded."""

from collections.abc import Iterator
from typing import Any

import pytest
import time_machine
from bson import ObjectId
from httpx import AsyncClient
from pymongo.errors import OperationFailure

from app.db import collections as C
from app.payments import gateway
from app.services import audit
from tests.builders import make_club
from tests.factories import quick_user
from tests.integration.test_bookings import NOW, bh, book, card

pytestmark = pytest.mark.db


@pytest.fixture
def frozen() -> Iterator[None]:
    with time_machine.travel(NOW, tick=False):
        yield


@pytest.fixture
def ledger(monkeypatch: pytest.MonkeyPatch) -> dict[str, list[Any]]:
    """Counts what reaches the (simulated) card provider."""
    seen: dict[str, list[Any]] = {"charges": [], "refunds": []}
    real_charge, real_refund = gateway.charge, gateway.refund

    def charge(token: str, amount: int, owner: ObjectId) -> gateway.Charge:
        ch = real_charge(token, amount, owner)
        seen["charges"].append(ch)
        return ch

    def refund(ref: str, amount: int) -> str:
        seen["refunds"].append((ref, amount))
        return real_refund(ref, amount)

    monkeypatch.setattr(gateway, "charge", charge)
    monkeypatch.setattr(gateway, "refund", refund)
    return seen


def transient() -> OperationFailure:
    exc = OperationFailure("simulated write conflict", code=112)
    exc._add_error_label("TransientTransactionError")
    return exc


@pytest.mark.usefixtures("frozen")
async def test_a_transient_retry_of_the_booking_transaction_charges_once(
    api: AsyncClient, ledger: dict[str, list[Any]], monkeypatch: pytest.MonkeyPatch
) -> None:
    club = await make_club(courts=1)
    u = await quick_user()
    tok = await card(api, u["token"])
    real_record = audit.record
    calls = {"n": 0}

    async def flaky_record(*args: Any, **kwargs: Any) -> Any:
        calls["n"] += 1
        if calls["n"] == 1:
            raise transient()  # after the charge, before commit: the driver re-runs the whole callback
        return await real_record(*args, **kwargs)

    monkeypatch.setattr(audit, "record", flaky_record)
    r = await book(
        api,
        u["token"],
        {"courtId": str(club["courts"][0]["_id"]), "slotStart": bh("16:00"), "payMode": "full_card", "cardToken": tok},
    )
    assert r.status_code == 201, r.text
    assert calls["n"] == 2  # the callback really ran twice
    assert len(ledger["charges"]) == 1
    assert ledger["refunds"] == []
    rows = [p async for p in C.payments().find({"type": "charge"})]
    assert len(rows) == 1
    assert rows[0]["gatewayRef"] == ledger["charges"][0].ref
    assert await C.bookings().count_documents({}) == 1


@pytest.mark.usefixtures("frozen")
async def test_a_charge_from_a_rolled_back_booking_is_refunded(
    api: AsyncClient, ledger: dict[str, list[Any]], monkeypatch: pytest.MonkeyPatch
) -> None:
    club = await make_club(courts=1)
    u = await quick_user()
    tok = await card(api, u["token"])

    async def broken_record(*args: Any, **kwargs: Any) -> Any:
        raise RuntimeError("audit store down")

    monkeypatch.setattr(audit, "record", broken_record)
    with pytest.raises(RuntimeError):
        await book(
            api,
            u["token"],
            {
                "courtId": str(club["courts"][0]["_id"]),
                "slotStart": bh("16:00"),
                "payMode": "full_card",
                "cardToken": tok,
            },
        )
    assert len(ledger["charges"]) == 1
    assert ledger["refunds"] == [(ledger["charges"][0].ref, ledger["charges"][0].amount)]
    assert await C.bookings().count_documents({}) == 0
    assert await C.payments().count_documents({}) == 0


def test_charge_once_reuses_the_charge_and_voids_it(ledger: dict[str, list[Any]]) -> None:
    owner = ObjectId()
    tok = gateway.tokenize(number="4242424242424242", exp_month=12, exp_year=2030, cvc="123", name="A", owner=owner)
    once = gateway.ChargeOnce(tok.token, owner)
    first = once.charge(5000)
    assert once.charge(5000) is first  # a re-run
    assert len(ledger["charges"]) == 1
    second = once.charge(4000)  # a re-run that computed another amount: the first charge is released
    assert ledger["refunds"] == [(first.ref, 5000)]
    once.void()
    assert ledger["refunds"][-1] == (second.ref, 4000)
    once.void()  # nothing left to void
    assert len(ledger["refunds"]) == 2
