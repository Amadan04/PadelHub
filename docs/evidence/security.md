# Security checks (P8)

Run on 8 Nov 2026 against the local stack (production build on `vite preview`, API in Docker).

## Dependency audits

| Tool | Result | Action |
|---|---|---|
| `pip-audit` 2.10.1 (backend runtime deps from `uv.lock`) | No known vulnerabilities | — |
| `pnpm audit` (frontend) | 3 moderate, 0 high, 0 critical | See below |

- `react-router` < 7.18 (GHSA-wrjc-x8rr-h8h6, open redirect via backslash paths in `<Link>`/`useNavigate`). **This affected us:** the post-login `?next=` check let `/\evil.com` through, and browsers read that as `//evil.com`. Fixed in our code with `lib/safeNext.ts`: a single leading `/`, no backslash or control characters anywhere. It's used by the login page and the guest-only route guard, with unit tests. The fixed version needs React Router 7, a major upgrade that is tracked in Dependabot.
- `react-router` (GHSA-337j-9hxr-rhxg, SSR `deserializeErrors`): not applicable. The app renders on the client and never passes hydration data.
- `react-router` (GHSA-x8j4-g9rr-8j87, slow pattern matching in `matchPath`/`matchRoutes` on very long paths, high) and GHSA-7m2v-44vx-v55w (tab character in `redirect()` paths, moderate), reported on 6 Dec 2026. The first is accepted for now and listed in `frontend/package.json` under `pnpm.auditConfig.ignoreGhsas` so `pnpm audit` in CI stays meaningful. It runs only in the visitor's own browser on the path they typed, so it cannot slow the server or other users. We do not use `redirect()` (no data routers or loaders). Both are fixed only in React Router 7, the same major upgrade tracked in Dependabot.
- `cross-spawn` < 7.1.1 (GHSA-ghv9-86vm-4v8m and two more, Windows command injection), pulled in by `@react-three/drei` through `cross-env`, a build-time tool. Pinned to 7.1.x with `pnpm.overrides` in `frontend/package.json`.
- `minimatch` < 11.0.1 (GHSA-g3hv-75wg-m249, ReDoS): a dev-only dependency of the TypeScript ESLint parser. It isn't in the shipped bundle.

## Headers

| Where | Headers |
|---|---|
| SPA (sent by the API process that serves the built app; the same values in `frontend/security-headers.json` for `vite preview`, so E2E, Lighthouse and ZAP run under them) | HSTS (production), `Content-Security-Policy: default-src 'self'; script-src 'self'; …; frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `X-Frame-Options: DENY` |
| API (`app/core/headers.py`, every response including errors) | Same set, a locked-down `default-src 'none'` CSP (the Swagger docs page keeps its own), `Cross-Origin-Opener-Policy: same-origin`, HSTS in production, and `Cache-Control: no-store` on credentialed requests or responses that set a cookie |

Checked by `backend/tests/test_headers.py` and by hand with `curl -I`. The app was loaded under the production CSP with no violations in the console; the 3D scenes still mount.

## OWASP ZAP (ghcr.io/zaproxy/zaproxy:stable)

| Scan | Target | Result | Report |
|---|---|---|---|
| Baseline (passive) | SPA on `vite preview` | 0 fail, 0 warn, 62 pass | [`zap/baseline.html`](zap/baseline.html) |
| API scan (active, from the OpenAPI definition) | API `/api/openapi.json` | 0 fail, 0 warn, 114 pass; informational only | [`zap/api-scan.html`](zap/api-scan.html) |

The informational items:
- **"Client error response" (294):** the expected 4xx answers to fuzzed input: 401, 403, 404, and 422 validation errors.
- **"Sensitive information in URL" (1):** the invite link's `?token=`. That is how emailed invite links work. The token is random, single-purpose, only previews or attaches one invite, and expires when the game starts.

## Other controls (spec/09)

Rate limits (slowapi), lockout, rotating refresh tokens with reuse detection, the CSRF `Origin` and `X-Requested-With` checks on refresh, `$`/`.` key rejection before routing, `extra="forbid"` on every model, deny-by-default RBAC (a unit test checks every route has a policy), audit redaction, and CSV formula-injection guard. Each is covered by the backend tests listed in `spec/12-traceability.md`.
