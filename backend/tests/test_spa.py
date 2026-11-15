"""The production image serves the built frontend from the API process (app/core/spa.py, T17)."""

import json
from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient

from app.core.config import get_settings
from app.core.headers import BASE, SPA_CSP
from app.main import create_app

FRONTEND = Path(__file__).resolve().parents[2] / "frontend"


@pytest.fixture
def dist(tmp_path: Path) -> object:
    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("<!doctype html><title>PadelHub</title>")
    (tmp_path / "assets" / "app-abc123.js").write_text("console.log(1)")
    (tmp_path / "favicon.svg").write_text("<svg/>")
    (tmp_path.parent / "secret.txt").write_text("outside")
    settings = get_settings()
    settings.static_dir = str(tmp_path)
    yield tmp_path
    settings.static_dir = None


async def _client() -> AsyncClient:
    return AsyncClient(transport=ASGITransport(app=create_app()), base_url="http://test")


async def test_client_routes_get_index_html(dist: Path) -> None:
    async with await _client() as c:
        for path in ("/", "/play", "/club/saar-padel-club?date=2026-11-12", "/me/bookings"):
            r = await c.get(path)
            assert r.status_code == 200, path
            assert "<title>PadelHub</title>" in r.text
            assert r.headers["cache-control"] == "no-cache"
            assert r.headers["content-security-policy"] == SPA_CSP


async def test_files_are_served_with_cache_rules(dist: Path) -> None:
    async with await _client() as c:
        js = await c.get("/assets/app-abc123.js")
        icon = await c.get("/favicon.svg")
        head = await c.head("/assets/app-abc123.js")
    assert js.text == "console.log(1)"
    assert js.headers["cache-control"] == "public, max-age=31536000, immutable"
    assert icon.headers["cache-control"] == "public, max-age=3600"
    assert head.status_code == 200


async def test_missing_assets_and_api_paths_are_404_not_html(dist: Path) -> None:
    async with await _client() as c:
        chunk = await c.get("/assets/gone-123.js")
        api = await c.get("/api/v1/nope")
        bare = await c.get("/api")
        health = await c.get("/api/v1/health")
    assert chunk.status_code == 404
    assert api.status_code == 404
    assert api.json()["error"]["code"] == "NOT_FOUND"
    assert bare.status_code == 404
    assert health.status_code == 200
    assert health.headers["content-security-policy"].startswith("default-src 'none'")


async def test_precompressed_copies_are_sent_when_accepted(dist: Path) -> None:
    import gzip

    js = dist / "assets" / "app-abc123.js"
    (dist / "assets" / "app-abc123.js.br").write_bytes(b"brotli-bytes")
    (dist / "assets" / "app-abc123.js.gz").write_bytes(gzip.compress(js.read_bytes()))
    async with await _client() as c:
        br = await c.get("/assets/app-abc123.js", headers={"Accept-Encoding": "gzip, br"})
        gz = await c.get("/assets/app-abc123.js", headers={"Accept-Encoding": "gzip"})
        plain = await c.get("/assets/app-abc123.js", headers={"Accept-Encoding": "identity"})
        no_br = await c.get("/assets/app-abc123.js", headers={"Accept-Encoding": "br;q=0, gzip"})
    assert br.headers["content-encoding"] == "br"
    assert "Accept-Encoding" in br.headers["vary"]
    assert br.headers["content-type"].startswith("text/javascript")
    assert br.headers["cache-control"] == "public, max-age=31536000, immutable"
    assert gz.headers["content-encoding"] == "gzip"
    assert gz.text == "console.log(1)"  # httpx decodes gzip
    assert "content-encoding" not in plain.headers
    assert "Accept-Encoding" in plain.headers["vary"]
    assert plain.text == "console.log(1)"
    assert no_br.headers["content-encoding"] == "gzip"


async def test_robots_txt_is_served_as_text(dist: Path) -> None:
    (dist / "robots.txt").write_text("User-agent: *\nAllow: /\n")
    async with await _client() as c:
        r = await c.get("/robots.txt")
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/plain")
    assert r.text.startswith("User-agent: *")


def test_the_frontend_ships_a_robots_txt() -> None:
    robots = (FRONTEND / "public" / "robots.txt").read_text(encoding="utf-8")
    assert "User-agent: *" in robots
    assert "Disallow: /api/" in robots


async def test_paths_cannot_escape_the_static_folder(dist: Path) -> None:
    async with await _client() as c:
        r = await c.get("/..%2Fsecret.txt")
    assert "outside" not in r.text


def test_missing_build_fails_fast(tmp_path: Path) -> None:
    settings = get_settings()
    settings.static_dir = str(tmp_path)
    try:
        with pytest.raises(RuntimeError, match=r"index\.html"):
            create_app()
    finally:
        settings.static_dir = None


def test_spa_headers_match_the_frontend_preview_headers() -> None:
    preview = json.loads((FRONTEND / "security-headers.json").read_text(encoding="utf-8"))
    assert preview["Content-Security-Policy"] == SPA_CSP
    for key, value in preview.items():
        if key != "Content-Security-Policy":
            assert BASE[key.lower()] == value, key
