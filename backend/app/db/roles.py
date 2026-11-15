"""Least-privilege role for the API's database user (decision P-35).

`readWrite` would let the API drop collections or the whole database. The `padelhubApp` role allows only what the
running API does: read and write documents (including inside transactions) and list collections and indexes.
Collections, validators and indexes are managed by `setup-db`, which runs as the admin user in the one-off `setup`
container. The same role is created on first start by deploy/mongo/init.js; keep the two lists in step.
"""

from typing import Any

from pymongo.errors import OperationFailure

APP_USER = "padelhub_app"
APP_ROLE = "padelhubApp"
APP_DB = "padelhub"
APP_ACTIONS = sorted(
    [
        "find",
        "insert",
        "update",
        "remove",
        "listCollections",
        "listIndexes",
        "collStats",
        "dbStats",
        "killCursors",
    ]
)
UNAUTHORIZED = 13


def role_privileges(db_name: str = APP_DB) -> list[dict[str, Any]]:
    return [{"resource": {"db": db_name, "collection": ""}, "actions": APP_ACTIONS}]


async def ensure_app_role(client: Any, db_name: str = APP_DB) -> str:
    """Create or update `padelhubApp` and make it the app user's only role. Idempotent.

    A no-op (with a message) where there is no `padelhub_app` user (local and CI databases without access control)
    or where the connected user may not manage users.
    """
    admin = client["admin"]
    try:
        info = await admin.command("usersInfo", {"user": APP_USER, "db": "admin"})
    except OperationFailure as exc:
        if exc.code == UNAUTHORIZED:
            return "app role: skipped (this user can't manage users)"
        raise
    if not info.get("users"):
        return f"app role: skipped (no {APP_USER} user, e.g. a local database without access control)"

    privileges = role_privileges(db_name)
    roles = await admin.command("rolesInfo", {"role": APP_ROLE, "db": "admin"})
    if roles.get("roles"):
        await admin.command("updateRole", APP_ROLE, privileges=privileges, roles=[])
    else:
        await admin.command("createRole", APP_ROLE, privileges=privileges, roles=[])
    current = {(r["role"], r["db"]) for r in info["users"][0].get("roles", [])}
    if current != {(APP_ROLE, "admin")}:
        await admin.command("updateUser", APP_USER, roles=[{"role": APP_ROLE, "db": "admin"}])
        return f"app role: {APP_USER} now has only {APP_ROLE} (was {sorted(current)})"
    return f"app role: {APP_USER} has {APP_ROLE}"
