"""Default rate limit on an UNDECORATED route (P-09 / fix 8bbbe80), LOCAL API with RATE_LIMIT_ENABLED=true.

GET /api/v1/clubs/stats has no @limiter.limit of its own, so it gets DEFAULT_LIMIT (120/minute per IP) from the
/api/v1 router dependency. Expected: 120 x 200, then 429 RATE_LIMITED with a Retry-After header; /health is exempt.

    cd backend && uv run python ../docs/deliverables/_shared/evidence/scripts/rate_limit_default.py
"""

import asyncio
import os
import time
from collections import Counter

import httpx

BASE = os.environ.get("BASE_URL", "http://localhost:8000")
assert "localhost" in BASE or "127.0.0.1" in BASE, "local stack only"
ROUTE = "/api/v1/clubs/stats"


async def main() -> None:
    async with httpx.AsyncClient(base_url=BASE, timeout=20) as c:
        print(f"# Default rate limit · {time.strftime('%Y-%m-%d %H:%M:%S')} · {BASE} · RATE_LIMIT_ENABLED=true")
        print(f"# {ROUTE} has no @limiter.limit decorator: DEFAULT_LIMIT = 120/minute per client IP\n")
        t0 = time.perf_counter()
        codes = []
        first429 = None
        for i in range(1, 126):
            r = await c.get(ROUTE)
            codes.append(r.status_code)
            if r.status_code == 429 and first429 is None:
                first429 = (i, r)
        print(f"125 sequential GET {ROUTE} in {time.perf_counter() - t0:.1f} s")
        for code, n in sorted(Counter(codes).items()):
            print(f"   {code}  x {n}")
        if first429:
            i, r = first429
            print(f"\nfirst 429 at request #{i}:")
            print(f"   HTTP {r.status_code}")
            for h in ("retry-after", "content-type", "x-request-id"):
                print(f"   {h}: {r.headers.get(h)}")
            print(f"   body: {r.text}")
            await asyncio.sleep(2)
            r2 = await c.get(ROUTE)
            print(f"\n2 s later: HTTP {r2.status_code}  retry-after: {r2.headers.get('retry-after')}  (counts down to the window reset)")
        h = Counter([(await c.get("/api/v1/health")).status_code for _ in range(30)])
        print(f"\n30 x GET /api/v1/health while {ROUTE} is limited: {dict(h)}  (health checks are exempt)")
        ok = codes[:120] == [200] * 120 and first429 is not None and first429[0] == 121 and first429[1].headers.get("retry-after", "").isdigit()
        print(f"\nRESULT: {'PASS' if ok else 'FAIL'} (expected 120 x 200, request 121 -> 429 RATE_LIMITED with Retry-After)")


if __name__ == "__main__":
    asyncio.run(main())
