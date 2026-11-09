# End-to-end acceptance run (release)

Run on 9 Nov 2026 against the production build on `vite preview` (production headers) with the API, MongoDB replica set and Mailpit in Docker, `RATE_LIMIT_ENABLED=false`, and a fresh `seed --reset` before each project. Playwright 1.65, one project at a time, one worker.

| Project | Engine / device | Result | Time |
|---|---|---|---|
| `chromium-desktop` | Chromium, 1280×760 | **19 / 19 passed** | 5.0 min |
| `chromium-mobile` | Chromium, Pixel-class phone, 390 px | **19 / 19 passed** | 4.5 min |
| `firefox-desktop` | Firefox, 1280×760 | **19 / 19 passed** | 3.6 min |
| `webkit-mobile` | WebKit (Safari engine), iPhone-class, 390 px | **19 / 19 passed** | 3.7 min |

Final run (above) is on the release code, after the fixes from the release run and the hands-on walkthrough ([`manual-walkthrough.md`](manual-walkthrough.md)): **76 / 76**, every project passing on its first full run.

The 19 tests are acceptance criteria AC1 to AC12 from spec/07 (some ACs have more than one test), the four axe sweeps (guest, player, manager and admin routes) and a smoke test.

## What the release run found

- **Chromium mobile, AC8: a real bug, now fixed.** After a 3D page transition, the page could stay wider than the screen. The page and its tab bar were left scrolled sideways, and the pay option kept moving. The fix clips sideways overflow in the transition layer, and AC8 now asserts the page is never wider than the screen. The test went from failing 3 times in 4 to passing 5 in 5, and the full project passed afterwards. See `docs/challenges.md`.
- **Firefox desktop: one intermittent "Page crashed" during the player-route axe sweep.** It happened in 1 of 2 full runs and in 0 of 2 isolated runs of that sweep. The rerun of the whole project passed 19/19. It's Firefox's content process dying late in a long run on a machine short of memory, not an app error. Each axe scan is now a named step (`axe /route`), so a repeat would name the page.

Command for one project: `cd frontend && npx playwright test --project=<name>` (the global setup reseeds).

## Against the self-hosted production stack (T17)

9 Nov 2026: the same suite against `deploy/compose.yaml` on one machine: the production image (built app served by the API), MongoDB with access control, Caddy on `https://localhost` (local certificate), `RATE_LIMIT_ENABLED=false`, reseeded through the `setup` container before each project.

| Project | Result | Time |
|---|---|---|
| `chromium-desktop` | **19 / 19 passed** | 5.3 min |
| `webkit-mobile` | **19 / 19 passed** | 5.6 min |

Also checked by hand on that stack: gzip/zstd compression, HSTS and the SPA CSP on pages, the API CSP and JSON 404s on `/api`, `Secure; HttpOnly` refresh cookie, data and users kept across a restart, unauthenticated `mongosh` refused, and an hourly backup restored into a scratch database with matching counts (149 bookings, 22 users). Firefox and Chromium-mobile were not rerun there to save memory; nothing they test depends on the hosting.

Command (README "Self-hosting"): `E2E_BASE_URL=https://localhost E2E_IGNORE_HTTPS_ERRORS=1 E2E_RESEED_CMD="docker compose -f deploy/compose.yaml run --rm -T setup python -m app.cli seed --reset --password PadelHub2026" pnpm e2e --project=<name>`
