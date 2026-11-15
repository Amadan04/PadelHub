# 09 · Security and Privacy

Goal: 0 high-risk findings (NFR04), PDPL-aligned (NFR11), and a clear story for COSC 412 PR2 ("security checklist", "RBAC defined and tested", "injection prevention").

## Authentication

| Item | Rule |
|---|---|
| Passwords | bcrypt cost 12; ≥ 8 chars; reject common passwords (a built-in list of 68 entries in `app/core/passwords.py`, P-26; not a 10k list); never logged |
| Access token | JWT HS256 (`JWT_SECRET` ≥ 32 bytes), 15 min, claims `sub, role, clubId, ver (tokenVersion), iat, exp, jti`; stored in memory only |
| Refresh token | 256-bit random, sent as `ph_rt` cookie: `HttpOnly; Secure; SameSite=Lax; Path=/api/v1/auth; Max-Age=7d`. Stored hashed (SHA-256) in `sessions`. **Rotated on every use; reuse of a rotated token revokes the whole family** |
| Logout | revoke session, clear cookie |
| Role/status change, password reset | bump `users.tokenVersion` → existing access tokens rejected; revoke all sessions |
| Lockout | 5 consecutive failures → 15 min (`423`), counter reset on success; generic "Email/username or password is incorrect" |
| Email verification / reset | random 256-bit tokens, stored hashed, single use, 24 h / 30 min; reset response is identical whether the email exists or not |
| CSRF | Access token in header (not cookie) for all API calls; the refresh endpoint is protected by `SameSite=Lax` + `Origin` check + requiring `X-Requested-With: fetch` |

## Authorization (RBAC, deny by default)

Every route declares `Depends(require_roles(...))`; a test enumerates all routes and fails if one lacks a policy (except an explicit Public allowlist). Resource checks happen in services (ownership, club scope).

| Resource | Guest | Player | Club manager | Admin |
|---|---|---|---|---|
| Clubs (approved) / availability / reviews | Read | Read | Read | Read |
| Own club settings, courts, blocks | — | — | CRUD (own club, `version`) | Full |
| Bookings | — | Create (verified); read own (booker/invitee); cancel own (booker); pay own share; mark cash (booker) | Read/status/cancel/walk-in for own club; mark cash | Read all; cancel any |
| Payments ledger | — | Own booking rows | Own club rows | All |
| Waitlist | — | Own | — | Read |
| Notifications | — | Own | Own | Own |
| Reviews | Read | Create (eligible), edit/delete own, report | Read own club | Remove/keep, read all |
| Users | — | Self; search (name/username only) | Name + phone of players with a booking at own club | Full; role/status |
| Audit log | — | — | — | Read |

Managers' `clubId` comes from the token **and** is re-checked against the DB on writes (a demoted manager's old token fails via `tokenVersion`).

## Input validation and injection

- Pydantic v2 models, `extra="forbid"`, strict types (`StrictStr`, `conint`, enums, regex for phone/username/times, `ObjectId` validator).
- A request middleware rejects any JSON key that starts with `$` or contains `.` (recursive) → 422 (blocks operator injection like `{"email": {"$ne": null}}` even before typing).
- Queries are built only from validated values; no user input is ever passed as a query document or `$where`; text search uses `$text` with the string as a value.
- Output encoding: React escapes by default; review comments render as text; no `dangerouslySetInnerHTML`.
- File uploads: none in v1 (photo URLs validated as `https://` and shown with `referrerpolicy="no-referrer"`).
- Mongo `$jsonSchema` validators catch writes that bypass the API.

## Card data (simulated gateway)

- Card number and CVC are sent **once** over HTTPS to `POST /payments/tokens`, validated (Luhn, expiry, CVC format) and immediately discarded. The response token is an HMAC-SHA256-signed payload `{brand, last4, approved, exp (10 min), nonce}`; nothing is stored server-side until a charge, which stores only `brand` and `last4`.
- Request bodies of `/payments/tokens` are excluded from logs and error reports; the frontend clears the form on success and never puts card data in URLs, state stores or localStorage.
- Documented as "simulated, PCI-DSS out of scope; a real provider's hosted fields would replace the form".

## Transport and headers

- HTTPS only. **Live site:** TLS ends at Cloudflare's edge; `cloudflared` on the server keeps an outbound-only tunnel and forwards to the app on `http://127.0.0.1:8088` (loopback only, no inbound ports; P-31). **Alternative:** Caddy with automatic Let's Encrypt certificates on ports 80/443 (`--profile caddy`, T17). The app sends HSTS `max-age=31536000; includeSubDomains` in production. Traffic between the app and MongoDB stays on the internal Docker network without TLS.
- SPA headers (sent by the API process that serves the built app, `app/core/headers.py`; the same values in `frontend/security-headers.json` for `vite preview`): `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'` (adjust if HDRI/fonts are remote — they are self-hosted), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- API: same headers + `Cache-Control: no-store` on authenticated responses.
- CORS: disabled in production (same origin); dev allowlist `http://localhost:5173`.
- Rate limits in [05](05-api.md#conventions). The real order of a request to `/api/v1`: request ID and logging → security headers → `$`/dot input guard (400 before routing) → HEAD-as-GET → routing → **default limit 120/min per client IP** (`default_rate_limit`, a dependency of the `/api/v1` router; skipped for routes with their own limit and for `/health`, `/health/ready`) → the route's auth/RBAC dependencies and parameter/body validation (FastAPI resolves them together) → the endpoint, where `@limiter.limit` routes (login, register, forgot/reset, resend, card tokens, bookings) check their own limit first. A 429 carries `Retry-After`. The built frontend (SPA files) is outside `/api/v1` and never limited. `RATE_LIMIT_ENABLED=false` switches every limit off (E2E trial stacks only). Before 15 Nov only the decorated routes were limited: slowapi's middleware was never installed, and it can't find endpoints inside FastAPI's included routers anyway (P-42).

## Database security

- MongoDB (self-hosted, T17): no published port (internal Docker network only), access control with a replica-set keyfile, DB users: `padelhub_app` (custom role `padelhubApp`: find, insert, update, remove, listCollections, listIndexes, collStats, dbStats, killCursors on `padelhub` only; no drop, collMod, index or user management; P-35), `padelhub_backup` (backup/read role), no admin creds in the app (the admin user is used only by the one-off `setup` container for `setup-db` and seeding). `mongod` runs with `--noscripting`: no server-side JavaScript (`$where`, `$function`, `$accumulator`, mapReduce), which the app never uses (P-39).
- Encryption at rest: the server's disk encryption (operator's responsibility on a self-hosted machine). Backups encrypted with `age` before they leave the server.
- Least data: phone not copied into bookings; audit redaction.

## Privacy (PDPL, NFR11)

- Privacy notice page (`/privacy`) and terms (`/terms`), linked at registration.
- Phone visible only per D15. Emails never shown to other players.
- Account deletion per BR-112. Data retention: audit 1 year (TTL), notifications 180 days (TTL), sessions/tokens TTL.

## Secrets

`MONGODB_URI`, `JWT_SECRET`, `CARD_TOKEN_SECRET`, `SMTP_HOST/PORT/USER/PASSWORD`, `MAIL_FROM`, `APP_BASE_URL`, `DEMO_MODE`, `BACKUP_URI`, `BACKUP_ENCRYPTION_KEY`. Stored in `deploy/.env` on the server (git-ignored, `deploy/.env.example` documents it, plus `MONGO_ROOT_PASSWORD`, `MONGO_APP_PASSWORD`, `MONGO_BACKUP_PASSWORD`); `.env.example` lists them without values; `gitleaks` in CI.

## Security testing (evidence for both courses)

| Check | Tool | When |
|---|---|---|
| RBAC matrix | Pytest: every route × every role → expected status | CI |
| Injection | Pytest: `$`-keys, operator objects, oversized strings, wrong types | CI |
| Auth flows | Pytest: lockout, refresh rotation + reuse detection, tokenVersion revocation, reset single-use | CI |
| Dependencies | `pnpm audit`, `pip-audit`, Dependabot | CI + weekly |
| Secrets | `gitleaks` | CI |
| DAST | OWASP ZAP baseline against the preview URL | Weekly + before each report; report saved to `docs/evidence/` |
| Headers | securityheaders.com / Mozilla Observatory screenshot | Before final |
