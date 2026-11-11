"""Profile pictures (FR24, P-27): upload, read back, replace, remove, and the checks on what is uploaded."""

import base64

import pytest
from httpx import AsyncClient

from app.db import collections as C
from app.db.collections import oid
from tests.factories import auth, register

pytestmark = pytest.mark.db

# smallest valid headers for each type; the API checks the magic bytes, not the full image
WEBP = b"RIFF\x24\x00\x00\x00WEBPVP8 " + b"\x00" * 24
PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 24


def data_url(kind: str, data: bytes) -> str:
    return f"data:{kind};base64,{base64.b64encode(data).decode()}"


async def test_upload_read_replace_remove(api: AsyncClient) -> None:
    me = await register(api)
    h = auth(me["token"])
    assert me["user"]["avatarUpdatedAt"] is None
    assert (await api.get("/api/v1/me/avatar", headers=h)).status_code == 404

    r = await api.put("/api/v1/me/avatar", json={"image": data_url("image/webp", WEBP)}, headers=h)
    assert r.status_code == 200, r.text
    first = r.json()["avatarUpdatedAt"]
    assert first
    got = await api.get("/api/v1/me/avatar", headers=h)
    assert got.status_code == 200
    assert got.headers["content-type"] == "image/webp"
    assert got.content == WEBP
    assert got.headers["cache-control"].startswith("private")
    assert (await api.get("/api/v1/me", headers=h)).json()["avatarUpdatedAt"] == first

    r = await api.put("/api/v1/me/avatar", json={"image": data_url("image/png", PNG)}, headers=h)
    assert r.status_code == 200
    assert r.json()["avatarUpdatedAt"] != first
    assert (await api.get("/api/v1/me/avatar", headers=h)).content == PNG
    assert await C.avatars().count_documents({"_id": oid(me["id"])}) == 1

    r = await api.delete("/api/v1/me/avatar", headers=h)
    assert r.status_code == 200
    assert r.json()["avatarUpdatedAt"] is None
    assert (await api.get("/api/v1/me/avatar", headers=h)).status_code == 404


@pytest.mark.parametrize(
    "image",
    [
        "not a data url",
        data_url("image/png", WEBP),  # claims PNG, is WebP
        data_url("image/webp", b"<svg onload=alert(1)>"),  # not an image we accept
        "data:image/svg+xml;base64," + base64.b64encode(b"<svg/>").decode(),
        "data:image/webp;base64,@@@",
    ],
)
async def test_rejects_bad_uploads(api: AsyncClient, image: str) -> None:
    me = await register(api)
    r = await api.put("/api/v1/me/avatar", json={"image": image}, headers=auth(me["token"]))
    assert r.status_code == 422, r.text


async def test_rejects_large_upload(api: AsyncClient) -> None:
    me = await register(api)
    big = data_url("image/webp", WEBP + b"\x00" * (100 * 1024))
    r = await api.put("/api/v1/me/avatar", json={"image": big}, headers=auth(me["token"]))
    assert r.status_code == 422


async def test_needs_login(api: AsyncClient) -> None:
    assert (await api.get("/api/v1/me/avatar")).status_code == 401
    assert (await api.put("/api/v1/me/avatar", json={"image": data_url("image/webp", WEBP)})).status_code == 401


async def test_deleting_the_account_deletes_the_picture(api: AsyncClient) -> None:
    me = await register(api)
    h = auth(me["token"])
    await api.put("/api/v1/me/avatar", json={"image": data_url("image/webp", WEBP)}, headers=h)
    r = await api.request("DELETE", "/api/v1/me", json={"password": me["payload"]["password"]}, headers=h)
    assert r.status_code in (200, 204), r.text
    assert await C.avatars().count_documents({"_id": oid(me["id"])}) == 0
