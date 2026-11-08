"""FR03 deny-by-default: every API route must declare exactly one access policy dependency
(`public`, `logged_in` or `require_roles(...)`). A route without one fails this test."""

from fastapi.dependencies.models import Dependant
from fastapi.routing import APIRoute

from app.auth.deps import POLICY_ATTR
from app.main import create_app


def _policies(dep: Dependant) -> set[str]:
    found: set[str] = set()
    call = dep.call
    if call is not None and hasattr(call, POLICY_ATTR):
        found.add(getattr(call, POLICY_ATTR))
        return found  # a policy's own sub-dependencies (e.g. logged_in inside require_roles) don't count
    for sub in dep.dependencies:
        found |= _policies(sub)
    return found


def test_every_route_declares_a_policy() -> None:
    app = create_app()
    missing: list[str] = []
    routes = [r for r in app.routes if isinstance(r, APIRoute) and r.path.startswith("/api/v1")]
    assert routes, "no API routes found"
    for route in routes:
        if not _policies(route.dependant):
            missing.append(f"{sorted(route.methods)} {route.path}")
    assert not missing, "routes without an access policy:\n" + "\n".join(missing)


def test_policy_names_are_known() -> None:
    app = create_app()
    for route in app.routes:
        if isinstance(route, APIRoute) and route.path.startswith("/api/v1"):
            for policy in _policies(route.dependant):
                assert policy in {"public", "logged_in"} or policy.startswith("roles:"), policy
