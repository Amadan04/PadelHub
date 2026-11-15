"""Auth security demonstration against the LOCAL stack with rate limiting ENABLED (RATE_LIMIT_ENABLED=true).

Shows: account lockout after 5 wrong passwords (423, 15 min, holds even with the right password),
per-IP rate limit on /auth/* (429), password policy rejections (422) and the refresh-cookie flags.

    cd backend && uv run python ../docs/deliverables/_shared/evidence/scripts/auth_security.py

Never point this at the deployed site. Demo password comes from the seed (docs/getting-started.md) and is
never printed.
"""

import asyncio
import json
import os
import sys
import time

import httpx

BASE = os.environ.get("BASE_URL", "http://localhost:8000")
assert "localhost" in BASE or "127.0.0.1" in BASE, "local stack only"
DEMO_PW = os.environ.get("DEMO_PASSWORD", "PadelHub2026")
H = {"X-Requested-With": "fetch", "Content-Type": "application/json"}


def line(n: int, what: str, r: httpx.Response) -> None:
    try:
        body = r.json()
        code = body.get("error", {}).get("code") if isinstance(body, dict) and "error" in body else "ok"
        msg = body.get("error", {}).get("message", "") if isinstance(body, dict) and "error" in body else ""
    except Exception:
        code, msg = "-", r.text[:80]
    print(f"{n:>3}  {what:<44} -> {r.status_code}  {code:<20} {msg}")


async def main() -> None:
    async with httpx.AsyncClient(base_url=BASE, headers=H, timeout=20) as c:
        print(f"# Auth security demo · {time.strftime('%Y-%m-%d %H:%M:%S')} · {BASE} · RATE_LIMIT_ENABLED=true\n")
        print("## 1. Lockout: 5 wrong passwords for fatima@padelhub.bh (per-account counter, D12)")
        n = 0
        for i in range(5):
            n += 1
            r = await c.post("/api/v1/auth/login", json={"identifier": "fatima@padelhub.bh", "password": f"wrong-{i}x9"})
            line(n, f"login fatima, wrong password #{i + 1}", r)
            if r.status_code == 423:
                print(f"       lockUntil = {r.json()['error'].get('details', {}).get('until')}")
        print("\n   waiting 61 s so the per-IP rate limit window (5/minute) resets ...")
        await asyncio.sleep(61)
        n += 1
        r = await c.post("/api/v1/auth/login", json={"identifier": "fatima@padelhub.bh", "password": DEMO_PW})
        line(n, "login fatima, CORRECT password while locked", r)

        print("\n## 2. Rate limit: 6 rapid logins from one IP (auth limit 5/minute;20/hour)")
        await asyncio.sleep(61)
        for i in range(6):
            n += 1
            r = await c.post("/api/v1/auth/login", json={"identifier": "nobody@example.com", "password": "Wrongpass1"})
            line(n, f"login unknown user, request #{i + 1}", r)
            if r.status_code == 429:
                print(f"       Retry-After header: {r.headers.get('retry-after')}")

        print("\n## 3. Password policy on /auth/register (server is the authority, spec BR-110)")
        await asyncio.sleep(61)
        base = {
            "role": "player",
            "name": "Policy Test",
            "username": "policytest",
            "email": "policy.test@example.com",
            "phone": "+97333001122",
            "acceptTerms": True,
        }
        for pw, why in [("short1", "7 chars"), ("onlyletters", "no digit"), ("password1", "common password"), ("policytest99", "contains username")]:
            n += 1
            r = await c.post("/api/v1/auth/register", json={**base, "password": pw})
            line(n, f"register, password {why}", r)
            if r.status_code == 422:
                print(f"       detail: {json.dumps(r.json()['error'].get('details'))[:160]}")

        print("\n## 4. Refresh-token cookie flags on a successful login (noor@padelhub.bh)")
        await asyncio.sleep(61)
        n += 1
        r = await c.post("/api/v1/auth/login", json={"identifier": "noor@padelhub.bh", "password": DEMO_PW})
        line(n, "login noor, correct password", r)
        sc = r.headers.get("set-cookie", "")
        name, _, rest = sc.partition("=")
        _, _, attrs = rest.partition(";")
        print(f"       Set-Cookie: {name}=<redacted 256-bit token>;{attrs}")
        body = r.json()
        tok = body.get("accessToken", "")
        print(f"       body: accessToken=<JWT {len(tok)} chars, header {tok.split('.')[0] if tok else ''}> (kept in memory by the SPA, not a cookie)")
        print(f"       Cache-Control: {r.headers.get('cache-control')}")
        print("       Note: Secure is added when ENV is production/preview (app/api/v1/auth.py: secure=s.env in ('production','preview')); this local run is ENV=local over http.")


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
