from svgkit import *


def build() -> SVG:
    W, H = 1100, 1214
    s = SVG(W, H, "PadelHub production architecture",
            "Browser to Cloudflare edge to Cloudflare Tunnel to the app container on 127.0.0.1:8088, MongoDB on the "
            "internal network, setup and backup containers, SMTP, and the GitHub Actions deploy path.")
    s.header("PadelHub production architecture", "Verified against deploy/compose.yaml, Dockerfile and .github/workflows (commit 94f39f2)")

    # ---------------- left column (outside the server)
    LX, LW = 24, 292
    bb = s.box(LX, 92, LW, 108, "Browser", [
        "React 18 SPA (player, manager, admin)",
        ("Bearer access token (15 min) + HttpOnly ph_rt refresh cookie", {"fill": MUTED, "size": 12.5}),
    ], head=INK)
    s.line([(LX + LW / 2, bb), (LX + LW / 2, bb + 40)], stroke=INK)
    s.label(LX + LW / 2 + 40, bb + 24, "HTTPS", anchor="middle")
    eb = s.box(LX, bb + 42, LW, 130, "Cloudflare edge", [
        "padelhub.devziyad.top",
        "TLS, proxy, DNS",
        ("adds CF-Connecting-IP (used as the client IP: CLIENT_IP_HEADER)", {"fill": MUTED, "size": 12.5}),
    ], head="#f38020")

    sb = s.box(LX, 440, LW, 140, "SMTP relay (Brevo)", [
        "smtp-relay.brevo.com:587, STARTTLS",
        ("verify, reset, invite and event emails; sent after the transaction commits", {"fill": MUTED, "size": 12.5}),
        ("values live only in deploy/.env (docs/hosting-guide.md)", {"fill": MUTED, "size": 12.5}),
    ], head=MUTED)

    # legend
    ly = sb + 30
    s.rect(LX, ly, LW, 250, fill=SOFT, stroke=RULE, sw=1)
    s.text(LX + 12, ly + 26, "Legend", size=15, weight=700)
    s.line([(LX + 14, ly + 50), (LX + 70, ly + 50)], stroke=INK)
    s.text(LX + 80, ly + 55, "request / data flow", size=13)
    s.line([(LX + 14, ly + 78), (LX + 70, ly + 78)], stroke=BLUE, sw=2)
    s.text(LX + 80, ly + 83, "deploy path (GitHub Actions)", size=13)
    s.line([(LX + 14, ly + 106), (LX + 70, ly + 106)], stroke=G400, dash="6 5")
    s.text(LX + 80, ly + 111, "optional, not used live", size=13)
    s.rect(LX + 14, ly + 124, 56, 22, fill=WHITE, stroke=INK, sw=1.2, dash="5 4", rx=4)
    s.text(LX + 80, ly + 140, "Docker host boundary", size=13)
    s.chip(LX + 14, ly + 158, "lime", size=12)
    s.text(LX + 80, ly + 172, "container hardening", size=13)
    s.para(LX + 14, ly + 200, "Only 127.0.0.1:8088 is published. MongoDB has no published port.", LW - 28, size=12.5,
           fill=MUTED)

    # ---------------- server boundary
    SX, SY, SW, SH = 340, 78, 738, 952
    s.rect(SX, SY, SW, SH, fill="#fbfcfe", stroke=INK, sw=1.4, dash="7 5", rx=14)
    s.text(SX + 16, SY + 26, "Production server: Linux + Docker Compose project padelhub-prod (deploy/compose.yaml)",
           size=14, weight=700)
    AX, BX, CW = 360, 718, 340

    # row 1: cloudflared, caddy
    cb = s.box(AX, 120, CW, 112, "cloudflared (Cloudflare Tunnel)", [
        "outbound-only connection to Cloudflare; no inbound ports",
        ("runs on the host, not in compose; forwards to http://127.0.0.1:8088", {"fill": MUTED, "size": 12.5}),
    ], head=BLUE)
    s.box(BX, 120, CW, 112, "caddy:2 (optional)", [
        "only with --profile caddy: ports 80/443, Let's Encrypt",
        ("used by the CI smoke test; not in the live deploy", {"fill": MUTED, "size": 12.5}),
    ], stroke=G400, dash="6 5", head=G400)

    # edge -> cloudflared
    s.line([(LX + LW, bb + 100), (330, bb + 100), (330, 176), (AX, 176)], stroke=INK)
    s.label(330, 240, "tunnel", anchor="middle", size=12)

    # row 2: app
    AY, AH = 272, 268
    s.rect(AX, AY, BX + CW - AX, AH, fill=WHITE, stroke=INK, sw=2)
    s.add(f'<path d="M{AX},{AY + 10} a10,10 0 0 1 10,-10 h{BX + CW - AX - 20} a10,10 0 0 1 10,10 v42 h-{BX + CW - AX} z" fill="{INK}"/>')
    s.text(AX + 12, AY + 23, "app: one image (Dockerfile: node:22-bookworm-slim build, python:3.12-slim run)", size=15,
           weight=700, fill=WHITE)
    s.text(AX + 12, AY + 43, "published on 127.0.0.1:${APP_PORT:-8088} -> 8000 only (loopback)", size=12.5, fill=LIME)
    # inner boxes
    s.box(AX + 14, AY + 66, 330, 112, "FastAPI 0.162 + uvicorn", [
        "/api/v1: 94 operations (11 routers)",
        "/api/docs (OpenAPI), /api/v1/health",
        ("PyMongo async client, retryWrites", {"fill": MUTED, "size": 12.5}),
    ], fill=BLUE_T, stroke=BLUE, size=13.5, title_size=15)
    s.box(AX + 356, AY + 66, 328, 112, "Built React SPA (STATIC_DIR)", [
        "served by the same process: one origin",
        "client routes fall back to index.html",
        ("same-origin refresh cookie, CORS off in production", {"fill": MUTED, "size": 12.5}),
    ], fill=BLUE_T, stroke=BLUE, size=13.5, title_size=15)
    s.para(AX + 14, AY + 200,
           "Middleware: security headers (CSP, HSTS), input guard ($ and . keys, 256 KB); per route: RBAC "
           "dependency, Pydantic extra=forbid, slowapi limits. Jobs loop every 300 s.",
           BX + CW - AX - 28, size=13)
    cx = AX + 14
    for c in ["read_only rootfs", "tmpfs /tmp", "cap_drop: ALL", "no-new-privileges", "non-root uid 10001"]:
        cx += s.chip(cx, AY + AH - 32, c, size=11.5) + 6

    # cloudflared -> app
    s.line([(AX + CW / 2, cb), (AX + CW / 2, AY)], stroke=INK)
    s.label(AX + CW / 2 + 74, 254, "HTTP to 127.0.0.1:8088", anchor="middle")
    s.line([(BX + CW / 2, cb), (BX + CW / 2, AY)], stroke=G400, dash="6 5")
    s.label(BX + CW / 2 + 60, 254, "reverse_proxy app:8000", anchor="middle", fill=MUTED)

    # app -> SMTP
    s.line([(AX, 500), (LX + LW, 500)], stroke=INK)
    s.label(328, 492, "SMTP", anchor="middle", size=12)

    # row 3: mongo + setup
    MY = 582
    mongo_bottom = s.box(AX, MY, CW, 186, "mongo (mongo:8.0)", [
        "single-node replica set rs0, keyFile auth, --noscripting (transactions need a replica set)",
        "internal Docker network only; volume mongo-data",
        ("users: padelhub_app (custom CRUD-only role padelhubApp: no drop, index or collMod), padelhub_backup (backup role), root (setup, restores)",
         {"fill": MUTED, "size": 12.5}),
        ("CI tests run on mongo:7.0 (P-25)", {"fill": MUTED, "size": 12.5}),
    ], head="#116149")
    s.line([(AX + 120, AY + AH), (AX + 120, MY)], stroke=INK, arrow_start=True)
    s.label(AX + 128, 563, "w:majority transactions as padelhub_app", anchor="start", size=12)

    s.box(BX, MY, CW, 120, "setup (one-off, before app)", [
        ("python -m app.cli setup-db", {"mono": True, "size": 13}),
        "14 collections: $jsonSchema validators + 34 indexes, as root (idempotent)",
    ], head=MUTED)
    s.line([(BX, MY + 60), (AX + CW, MY + 60)], stroke=INK)
    s.label(BX - 9, MY + 50, "collMod", anchor="end", size=12)
    s.text(BX + CW - 8, MY + 140, "app depends_on setup: service_completed_successfully", size=12, fill=MUTED,
           anchor="end")

    # row 4: backup + backups dir
    BY = mongo_bottom + 46
    bk_bottom = s.box(AX, BY, CW, 128, "backup (mongo:8.0 + backup-loop.sh)", [
        "mongodump --gzip | openssl enc AES-256-CBC (PBKDF2) every 3600 s + .sha256",
        "keeps the newest BACKUP_KEEP=168 (7 days)",
    ], head="#116149")
    s.line([(AX + 250, mongo_bottom), (AX + 250, BY)], stroke=INK)
    s.label(AX + 258, BY - 17, "dump as padelhub_backup", anchor="start", size=12)
    s.box(BX, BY, CW, 128, "./backups (deploy/backups on host)", [
        "padelhub-<UTC stamp>.archive.gz.enc + .sha256",
        ("off-site: rclone cron on the host (.enc only, 30 days) or BACKUP_OFFSITE_CMD hook", {"fill": MUTED, "size": 12.5}),
    ], fill=SOFT, stroke=MUTED)
    s.line([(AX + CW, BY + 64), (BX, BY + 64)], stroke=INK)

    # ---------------- GitHub band
    GY = 1074
    s.rect(LX, GY - 12, W - 2 * LX, 132, fill=BLUE_T, stroke=BLUE, sw=1.2, rx=12)
    s.text(LX + 14, GY + 12, "GitHub: Amadan04/PadelHub (private)", size=14, weight=700, fill=BLUE)
    s.box(LX + 14, GY + 24, 300, 84, "CI (ci.yml)", [
        ("backend, frontend, image smoke test, secret scan; E2E by hand", {"size": 12.5}),
    ], stroke=BLUE, size=12.5, title_size=15)
    s.box(LX + 346, GY + 24, 330, 84, "Deploy (deploy.yml)", [
        ("workflow_run after CI succeeds on a push to main; concurrency group deploy", {"size": 12.5}),
    ], stroke=BLUE, size=12.5, title_size=15)
    s.box(LX + 708, GY + 24, 330, 84, "Self-hosted runner (padelhub-deploy)", [
        ("on the server; polls GitHub outbound; compose up --build, health check, rollback", {"size": 12.5}),
    ], stroke=BLUE, size=12.5, title_size=15)
    s.line([(LX + 314, GY + 66), (LX + 346, GY + 66)], stroke=BLUE, sw=2)
    s.line([(LX + 676, GY + 66), (LX + 708, GY + 66)], stroke=BLUE, sw=2)
    # runner -> app (deploy)
    s.line([(1066, GY + 24), (1066, 470), (BX + CW, 470)], stroke=BLUE, sw=2)
    s.label(1058, 1054, "runner: docker compose up -d --build", anchor="end", fill=BLUE, size=12.5, weight=600)
    return s


if __name__ == "__main__":
    import sys
    open(sys.argv[1], "w", encoding="utf-8").write(build().render())
