"""Spoofed X-Forwarded-For must not change the rate-limit key (P-03)."""

from collections.abc import Iterator

import pytest
from starlette.requests import Request

from app.core.config import get_settings
from app.core.net import client_ip


def req(xff: str | None, peer: str = "10.0.0.9") -> Request:
    headers = [(b"x-forwarded-for", xff.encode())] if xff is not None else []
    return Request({"type": "http", "headers": headers, "client": (peer, 1234)})


@pytest.fixture
def hops() -> Iterator[object]:
    settings = get_settings()
    old = settings.trusted_proxy_hops, settings.client_ip_header
    yield settings
    settings.trusted_proxy_hops, settings.client_ip_header = old


def test_header_ignored_without_trusted_proxies(hops: object) -> None:
    get_settings().trusted_proxy_hops = 0
    assert client_ip(req("1.2.3.4")) == "10.0.0.9"


def test_rightmost_trusted_entry_is_used(hops: object) -> None:
    get_settings().trusted_proxy_hops = 2
    # client sent a fake "6.6.6.6"; the first proxy appended the real client, the second appended the first one's IP
    assert client_ip(req("6.6.6.6, 203.0.113.7, 76.76.21.1")) == "203.0.113.7"
    assert client_ip(req("203.0.113.7, 76.76.21.1")) == "203.0.113.7"


def test_short_header_falls_back_to_peer(hops: object) -> None:
    get_settings().trusted_proxy_hops = 2
    assert client_ip(req("76.76.21.1")) == "10.0.0.9"
    assert client_ip(req(None)) == "10.0.0.9"


def test_cdn_client_ip_header(hops: object) -> None:
    get_settings().trusted_proxy_hops = 1
    get_settings().client_ip_header = "CF-Connecting-IP"
    r = Request(
        {
            "type": "http",
            "headers": [(b"cf-connecting-ip", b"198.51.100.4"), (b"x-forwarded-for", b"172.70.1.1")],
            "client": ("10.0.0.9", 1234),
        }
    )
    assert client_ip(r) == "198.51.100.4"
    # missing or garbage header: back to X-Forwarded-For
    assert client_ip(req("172.70.1.1")) == "172.70.1.1"
    bad = Request(
        {"type": "http", "headers": [(b"cf-connecting-ip", b"not-an-ip"), (b"x-forwarded-for", b"172.70.1.1")]}
    )
    assert client_ip(bad) == "172.70.1.1"
