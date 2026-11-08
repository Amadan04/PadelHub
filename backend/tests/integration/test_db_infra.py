from typing import Any

import pytest
from pymongo.errors import OperationFailure

from app.core.money import to_d128
from app.core.time import utcnow
from app.db import collections as C
from app.db.transactions import run_txn
from app.services import audit, email


async def test_transaction_rolls_back_every_write(db: Any) -> None:
    class Boom(Exception):
        pass

    async def work(s: Any) -> None:
        await audit.record(
            s, actor_id="system", actor_role="system", action="test.a", collection="x", document_id=None
        )
        raise Boom

    with pytest.raises(Boom):
        await run_txn(work)
    assert await C.audit_logs().count_documents({}) == 0


async def test_transaction_commits(db: Any) -> None:
    async def work(s: Any) -> str:
        await audit.record(
            s, actor_id="system", actor_role="system", action="test.b", collection="x", document_id=None
        )
        return "ok"

    assert await run_txn(work) == "ok"
    assert await C.audit_logs().count_documents({"action": "test.b"}) == 1


async def test_audit_redacts_secrets_and_phone(db: Any) -> None:
    await audit.record(
        None,
        actor_id="system",
        actor_role="system",
        action="user.update",
        collection="users",
        document_id=None,
        before={"passwordHash": "x", "phone": "+97333124471", "name": "A"},
        after={"nested": {"tokenHash": "y", "ok": 1}},
    )
    row = await C.audit_logs().find_one({})
    assert row is not None
    assert "passwordHash" not in row["before"]
    assert row["before"]["phone"].endswith("4471")
    assert "+973" not in row["before"]["phone"]
    assert row["after"] == {"nested": {"ok": 1}}


async def test_validator_rejects_bad_documents(db: Any) -> None:
    with pytest.raises(OperationFailure):
        await C.payments().insert_one({"type": "charge", "amount": to_d128(1000), "createdAt": utcnow()})


async def test_memory_email_backend(db: Any) -> None:
    assert await email.send_email("a@b.c", "Hi", "Body")
    assert email.outbox[-1].subject == "Hi"
