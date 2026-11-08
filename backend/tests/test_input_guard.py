import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from pydantic import BaseModel, ConfigDict

from app.core.errors import install_error_handlers
from app.core.input_guard import InputGuardMiddleware, find_bad_key


class Body(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: str


def make_app() -> FastAPI:
    app = FastAPI()
    install_error_handlers(app)
    app.add_middleware(InputGuardMiddleware)

    @app.post("/echo")
    async def echo(body: Body) -> dict[str, str]:
        return {"email": body.email}

    return app


@pytest.mark.parametrize(
    ("doc", "expected"),
    [
        ({"email": "a@b.c"}, None),
        ({"email": {"$ne": None}}, "email/$ne"),
        ({"$where": "1"}, "$where"),
        ({"a.b": 1}, "a.b"),
        ({"list": [{"ok": 1}, {"$gt": 2}]}, "list[1]/$gt"),
        ([1, 2, {"x": {"y.z": 0}}], "[2]/x/y.z"),
    ],
)
def test_find_bad_key(doc: object, expected: str | None) -> None:
    assert find_bad_key(doc) == expected


async def test_operator_injection_rejected() -> None:
    async with AsyncClient(transport=ASGITransport(app=make_app()), base_url="http://t") as c:
        r = await c.post("/echo", json={"email": {"$ne": None}})
    assert r.status_code == 422
    body = r.json()["error"]
    assert body["code"] == "VALIDATION_ERROR"
    assert body["details"]["fields"][0]["field"] == "email/$ne"


async def test_clean_body_passes_through() -> None:
    async with AsyncClient(transport=ASGITransport(app=make_app()), base_url="http://t") as c:
        r = await c.post("/echo", json={"email": "hussain@padelhub.bh"})
    assert r.status_code == 200
    assert r.json() == {"email": "hussain@padelhub.bh"}


async def test_invalid_json_is_bad_request() -> None:
    async with AsyncClient(transport=ASGITransport(app=make_app()), base_url="http://t") as c:
        r = await c.post("/echo", content=b"{not json", headers={"content-type": "application/json"})
    assert r.status_code == 400


async def test_oversized_body_rejected() -> None:
    async with AsyncClient(transport=ASGITransport(app=make_app()), base_url="http://t") as c:
        r = await c.post("/echo", json={"email": "x" * (300 * 1024)})
    assert r.status_code == 413


async def test_extra_fields_forbidden() -> None:
    async with AsyncClient(transport=ASGITransport(app=make_app()), base_url="http://t") as c:
        r = await c.post("/echo", json={"email": "a@b.c", "role": "admin"})
    assert r.status_code == 422
