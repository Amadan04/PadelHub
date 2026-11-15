"""The API's database user gets the least-privilege `padelhubApp` role (P-35), idempotently, also on deployments
whose user still has readWrite."""

from typing import Any

import pytest

from app.db.client import get_client
from app.db.roles import APP_ACTIONS, APP_ROLE, APP_USER, ensure_app_role

pytestmark = pytest.mark.db

NEVER = {"dropCollection", "dropDatabase", "renameCollectionSameDB", "collMod", "dropIndex", "createUser", "grantRole"}


def test_role_has_no_destructive_actions() -> None:
    assert not NEVER & set(APP_ACTIONS)
    assert {"find", "insert", "update", "remove"} <= set(APP_ACTIONS)


async def test_skips_without_an_app_user(db: Any) -> None:
    admin = get_client()["admin"]
    if (await admin.command("usersInfo", {"user": APP_USER, "db": "admin"}))["users"]:
        pytest.skip("this server already has a padelhub_app user")
    assert "skipped" in await ensure_app_role(get_client(), "padelhub_test")


async def test_migrates_a_readwrite_user_and_is_idempotent(db: Any) -> None:
    admin = get_client()["admin"]
    if (await admin.command("usersInfo", {"user": APP_USER, "db": "admin"}))["users"]:
        pytest.skip("this server already has a padelhub_app user")
    await admin.command("createUser", APP_USER, pwd="test-only-pw1", roles=[{"role": "readWrite", "db": "padelhub"}])
    try:
        assert "now has only" in await ensure_app_role(get_client(), "padelhub")
        assert await ensure_app_role(get_client(), "padelhub") == f"app role: {APP_USER} has {APP_ROLE}"
        user = (await admin.command("usersInfo", {"user": APP_USER, "db": "admin"}))["users"][0]
        assert user["roles"] == [{"role": APP_ROLE, "db": "admin"}]
        role = (await admin.command("rolesInfo", {"role": APP_ROLE, "db": "admin"}, showPrivileges=True))["roles"][0]
        assert role["privileges"][0]["resource"] == {"db": "padelhub", "collection": ""}
        assert sorted(role["privileges"][0]["actions"]) == APP_ACTIONS
    finally:
        await admin.command("dropUser", APP_USER)
        if (await admin.command("rolesInfo", {"role": APP_ROLE, "db": "admin"}))["roles"]:
            await admin.command("dropRole", APP_ROLE)
