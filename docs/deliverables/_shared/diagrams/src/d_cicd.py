from svgkit import *

N = {"fill": MUTED, "size": 12}


def build() -> SVG:
    W = 1100
    s = SVG(W, 1400, "CI/CD pipeline",
            "Pull request and push to main run CI (backend, frontend, image smoke test, secret scan; E2E only by hand); "
            "a successful CI run on main triggers the Deploy workflow on the self-hosted runner with health check "
            "and rollback.")
    s.header("CI/CD: from pull request to production", ".github/workflows/ci.yml, deploy.yml, release.yml (job names as in the files)")
    y = 92
    # triggers
    s.text(24, y + 16, "Triggers", size=15, weight=700)
    x = 110
    for t in ["pull_request (any branch)", "push to main", "workflow_dispatch (by hand)"]:
        x += s.chip(x, y, t, size=13, fill=BLUE_T, color=BLUE) + 10
    s.text(110, y + 46, "concurrency group ci-<ref> (cancel in progress); env MONGO_IMAGE=mongo:7.0 (P-25); permissions: contents read", size=12.5, fill=MUTED)
    y += 66

    # CI frame
    fy = y
    s.text(36, y + 26, "CI workflow (ci.yml)", size=16, weight=700, fill=BLUE)
    y += 42
    cw = 336
    xs = [40, 382, 724]
    b1 = s.box(xs[0], y, cw, None, "Backend (lint, types, tests)", [
        "MongoDB 7.0 single-node replica set in Docker",
        "uv sync --frozen", "ruff check + ruff format --check", "mypy (strict)",
        "pytest --cov (218 tests; fails under 60 %)", "pip-audit --strict on runtime deps"], head=INK, size=13,
        title_size=15)
    b2 = s.box(xs[1], y, cw, None, "Frontend (lint, types, tests, build)", [
        "pnpm install --frozen-lockfile (Node 22)", "eslint, prettier --check, tsc",
        "vitest coverage (124 tests; threshold 40 %)", "vite build",
        "bundle budget: initial JS ≤ 170 KB gzip", "pnpm audit --prod --audit-level high"], head=INK, size=13,
        title_size=15)
    b3 = s.box(xs[2], y, cw, None, "Secret scan", [
        "gitleaks-action on the full history (fetch-depth 0)", ("allowlist: .gitleaks.toml", N)], head=INK,
        size=13, title_size=15)
    y2 = max(b1, b2) + 44
    s.text(40, y2 - 14, "needs: backend + frontend", size=12.5, fill=MUTED, weight=600)
    b4 = s.box(xs[0], y2, cw + 171, None, "Production image (build + smoke test)", [
        "throwaway secrets → docker compose --profile caddy up -d --build --wait",
        "seed with a random password; curl over HTTPS: /, /play, /api/v1/health, /api/v1/nope = 404, "
        "/api/v1/clubs, Strict-Transport-Security header",
        "curl http://127.0.0.1:8088/api/v1/health (the tunnel / deploy port)"], head=INK, size=13, title_size=15)
    b5 = s.box(xs[0] + cw + 171 + 22, y2, W - 40 - (xs[0] + cw + 171 + 22), None, "E2E (Playwright + axe)", [
        "only on workflow_dispatch (P-30)",
        "compose stack with RATE_LIMIT_ENABLED=false, seed --reset",
        "Chromium, Firefox, WebKit: 19 tests × 4 projects"], head=G400, size=13, title_size=15, dash="6 5",
        stroke=G400)
    for bx in (xs[0] + cw / 2, xs[1] + cw / 2):
        s.line([(bx, max(b1, b2) if bx < 380 else b2), (bx, y2)], stroke=INK)
    y = max(b4, b5) + 18
    s.rect(24, fy, W - 48, y - fy, fill="none", stroke=BLUE, sw=1.6, rx=12)

    # merge
    y += 26
    s.line([(W / 2, y - 26), (W / 2, y + 2)], stroke=INK)
    s.label(W / 2 + 140, y - 8, "PR checks green → merge to main", anchor="middle", size=13, weight=600)
    s.rect(W / 2 - 230, y + 4, 460, 40, fill=INK, stroke=INK, rx=20)
    s.text(W / 2, y + 30, "push to main → CI runs again on the merged commit", size=14, weight=700, fill=WHITE,
           anchor="middle")
    y += 44
    s.line([(W / 2, y), (W / 2, y + 34)], stroke=BLUE, sw=2)
    s.label(W / 2 + 10, y + 20, "workflow_run: CI completed with success, event push, branch main, same repo",
            anchor="start", size=12.5, fill=BLUE)
    y += 40

    # deploy frame
    fy = y
    s.text(36, y + 26, "Deploy workflow (deploy.yml): job \"Deploy to production\"", size=16, weight=700, fill=BLUE)
    s.text(36, y + 46, "runs-on [self-hosted, linux, padelhub-deploy]; concurrency group deploy (one at a time); "
                       "working dir /home/ziyad/padelhub-deploy/deploy", size=12.5, fill=MUTED)
    y += 64
    steps = [
        ("1 Check out commit", "SHA must be 40 hex and an ancestor of origin/main; read-only job token; "
                                          "deploy/.env and backups untouched"),
        ("2 Keep the running image", "tag the current padelhub:local as padelhub:previous"),
        ("3 Validate the compose file", "docker compose config -q"),
        ("4 Build and start", "docker compose up -d --build (setup applies validators + indexes first)"),
        ("5 Wait for healthy", "Docker health = healthy within 60 × 2 s, then curl /api/v1/health on the "
                               "published loopback port"),
    ]
    sw = (W - 48 - 24 - 4 * 16) / 5
    bottoms = []
    for i, (t, d) in enumerate(steps):
        x = 36 + i * (sw + 16)
        bottoms.append(s.box(x, y, sw, None, t, [(d, {"size": 12.5})], stroke=BLUE, size=12.5, title_size=13.5))
    hb = max(bottoms)
    for i in range(4):
        x = 36 + (i + 1) * (sw + 16)
        s.line([(x - 16, y + 40), (x - 2, y + 40)], stroke=BLUE, sw=2)
    y = hb + 40
    lastx = 36 + 4 * (sw + 16) + sw / 2
    ok = s.box(36, y, 500, None, "Success", [
        "Remove dangling images (docker image prune -f)",
        ("live at https://padelhub.devziyad.top (runs on 11 Nov 2026: 2 deploys, both green)", N)],
        head="#116149", size=13, title_size=15)
    bad = s.box(560, y, W - 36 - 560, None, "Failure in step 4 or 5 → roll back", [
        "print app + setup logs; tag padelhub:previous back to padelhub:local",
        "git checkout the previous commit (compose.yaml matches the image again)",
        "docker compose up -d --no-build; job fails with an error annotation",
        ("first deploy has no previous image: fail without rollback", N)], head=RED, size=13, title_size=15)
    s.line([(lastx, hb), (lastx, y)], stroke=RED, sw=1.8)
    s.label(lastx - 6, hb + 38, "unhealthy / error", anchor="end", size=12, fill=RED)
    s.line([(lastx - 70, hb), (lastx - 70, hb + 16), (286, hb + 16), (286, y)],
           stroke="#3c7a00", sw=1.8)
    s.label(300, hb + 30, "healthy", anchor="start", size=12, fill="#3c7a00")
    y = max(ok, bad) + 18
    s.rect(24, fy, W - 48, y - fy, fill="none", stroke=BLUE, sw=1.6, rx=12)

    # release + dependabot
    y += 22
    r1 = s.box(24, y, 520, None, "Release image (release.yml)", [
        "on a v* tag (or by hand): docker build-push to ghcr.io/amadan04/padelhub:<tag> and :latest",
        ("GITHUB_TOKEN only; GHA build cache; VITE_DEMO_MODE=true", N)], head=MUTED, size=13, title_size=15)
    r2 = s.box(564, y, W - 24 - 564, None, "Dependabot", [
        "npm, pip, GitHub Actions and Docker base images",
        ("6 update PRs open (actions, node 26 image); not merged", N)], head=MUTED, size=13, title_size=15)
    s.h = int(max(r1, r2) + 24)
    return s


if __name__ == "__main__":
    import sys
    open(sys.argv[1], "w", encoding="utf-8").write(build().render())
