"""List every API route with its declared access policy (RBAC definition, deny-by-default evidence).
Reuses the same introspection as backend/tests/unit/test_rbac_policy.py.

  cd backend && ENV=test PYTHONPATH=. uv run python ../docs/deliverables/_shared/evidence/scripts/route_policies.py
"""

from collections import Counter

from fastapi.routing import APIRoute

from app.auth.deps import POLICY_ATTR
from app.main import ROUTERS


def policies(dep) -> set[str]:
    found: set[str] = set()
    if dep.call is not None and hasattr(dep.call, POLICY_ATTR):
        return {getattr(dep.call, POLICY_ATTR)}
    for sub in dep.dependencies:
        found |= policies(sub)
    return found


rows = []
for router in ROUTERS:
    for r in router.routes:
        if isinstance(r, APIRoute):
            p = policies(r.dependant)
            rows.append((r.path, ",".join(sorted(r.methods)), " + ".join(sorted(p)) or "NONE (would fail CI)"))
rows.sort()
print(f"{'method':<8}{'path':<58}policy")
print("-" * 100)
for path, m, p in rows:
    print(f"{m:<8}{path:<58}{p}")
c = Counter(p for *_, p in rows)
print("\nroutes:", len(rows), "·", " · ".join(f"{k}: {v}" for k, v in c.most_common()))
print("routes without a policy:", sum(1 for *_, p in rows if p.startswith("NONE")))
