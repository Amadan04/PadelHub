"""What to do with a card charge when the transaction that recorded it raised (P-37, ambiguous commits).

`run_txn` can raise although the commit went through: an `UnknownTransactionCommitResult` that outlives the
driver's commit retries, or a network error after the server applied the commit. Voiding the charge then would
refund a booking or share payment that exists. Every card charge writes a `payments` row with its `gatewayRef` in
the same transaction, so that row is the proof of the commit: it is read back before anything is voided.
"""

import logging

from bson import ObjectId
from pymongo.errors import PyMongoError

from app.db import collections as C
from app.payments import gateway

log = logging.getLogger("padelhub.payments")


async def committed(card: gateway.ChargeOnce, booking_id: ObjectId) -> bool | None:
    """True when the charge's payment row exists (the commit went through), False when it doesn't, None when the
    database can't be read to tell."""
    if card.result is None:
        return False
    try:
        row = await C.payments().find_one({"bookingId": booking_id, "gatewayRef": card.result.ref}, {"_id": 1})
    except PyMongoError:
        return None
    return row is not None


async def void_unless_committed(card: gateway.ChargeOnce | None, booking_id: ObjectId | None) -> bool:
    """Called when the transaction raised. Returns True when the charge was in fact committed, so the caller
    answers as a success instead of the error. Refunds the charge only when it is known not to be committed; if
    that can't be read, the charge is kept and logged for reconciliation rather than refunded blindly."""
    if card is None or card.result is None:
        return False
    if booking_id is None:  # the callback failed before it chose a booking: nothing can hold the charge
        card.void()
        return False
    state = await committed(card, booking_id)
    if state is True:
        log.warning("transaction reported an error after commit; charge %s kept", card.result.ref)
        return True
    if state is None:
        log.error("commit outcome unknown; charge %s kept for reconciliation", card.result.ref)
        return False
    card.void()
    return False
