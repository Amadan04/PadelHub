"""Multi-document transactions (spec/04-data-model.md#transactions).

    result = await run_txn(lambda s: create_booking(s, ...))

Uses majority read/write concern; the driver retries the whole callback on TransientTransactionError
and the commit on UnknownTransactionCommitResult.
"""

from collections.abc import Awaitable, Callable

from pymongo.asynchronous.client_session import AsyncClientSession
from pymongo.read_concern import ReadConcern
from pymongo.read_preferences import ReadPreference
from pymongo.write_concern import WriteConcern

from app.db.client import get_client

Session = AsyncClientSession


async def run_txn[T](fn: Callable[[Session], Awaitable[T]]) -> T:
    async with get_client().start_session() as session:
        return await session.with_transaction(
            fn,
            read_concern=ReadConcern("majority"),
            write_concern=WriteConcern("majority"),
            read_preference=ReadPreference.PRIMARY,
        )
