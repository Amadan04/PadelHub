# Commit Ownership Log

Every commit is made under Abdulla's account. This log records **whose assigned work each commit is**, following the ownership table in [spec/14-team-workflow.md](../spec/14-team-workflow.md).

Kinds: **owned** = the owner's assigned work · **backup** = Abdulla's backup work in a teammate's area · **shared** = groundwork (spec, scaffold, CI, deploy, release).

A commit can't contain its own hash, so each commit adds the rows for the commits made before it. The newest commit is therefore always listed by the next one.

| Date | Commit | Subject | Owner | Kind | Area / UC |
|---|---|---|---|---|---|
| 2026-11-08 | `d76f1e4` | docs: add project docs, course requirements and rubrics | Abdulla | shared | Docs |
| 2026-11-08 | `22a1508` | Add PadelHub design handoff (reference only) | Abdulla | shared | Design |
| 2026-11-08 | `aa39fa7` | docs(spec): add build spec and team workflow | Abdulla | shared | Spec |
| 2026-11-08 | `cacb645` | docs: switch to single-identity commits with an ownership log | Abdulla | shared | Spec |
| 2026-11-08 | `b44a4fa` | docs: keep commit ownership in the log only | Abdulla | shared | Spec |
| 2026-11-08 | `0ac44fb` | docs(spec): add review checkpoints to the build plan | Abdulla | shared | Spec |
| 2026-11-08 | `77f7110` | chore: add repo-wide gitignore, editorconfig and prettierignore | Abdulla | shared | P0 repo hygiene |
| 2026-11-08 | `ac73961` | build(frontend): scaffold Vite React TypeScript app with Tailwind, tests and E2E setup | Hussain | owned | P0 frontend scaffold |
| 2026-11-08 | `69f9c8e` | build(backend): scaffold FastAPI app with settings, error envelope, JSON logging and health checks | Ziyad | owned | P0 backend scaffold |
| 2026-11-08 | `cf2e69a` | feat(security): reject JSON keys starting with $ or containing a dot before routing | Hussain | owned | P0 input validation (injection guard) |
| 2026-11-08 | `677d54b` | build: add docker compose stack (MongoDB 8 replica set, Mailpit, API) and API Dockerfile | Abdulla | owned | P0 Docker / local stack |
| 2026-11-08 | `54b01fa` | feat(db): add v2 schema validators and indexes with an idempotent setup script | Abdulla | owned | P0 data model / setup_db v2 |
| 2026-11-08 | `1802dfa` | ci: add GitHub Actions pipeline, Vercel and Render config, and env template | Abdulla | owned | P0 CI / deploy config |
| 2026-11-08 | `4e42249` | docs: mark P0 done, start challenges log, add hosting question | Abdulla | shared | P0 status / challenges log |
| 2026-11-08 | `bb8d923` | Merge P0 scaffold | Abdulla | shared | P0 merge |
| 2026-11-08 | `4e0729d` | feat(UC2): slot grid and time-band pricing services | Ziyad | owned | UC2/UC9 slot grid + pricing |
| 2026-11-08 | `04e187e` | feat(UC3): money helpers in fils with Decimal128 conversion | Abdulla | owned | UC3 money helpers |
| 2026-11-08 | `7f251c5` | feat(db): transaction helper, collection accessors and integration test fixtures | Abdulla | owned | Data model / transactions infra |
| 2026-11-08 | `c41ede7` | feat(UC11): audit logging inside transactions and the email service | Abdulla | backup | Backup for Hussain: audit logging + email service (UC11/UC7) |
| 2026-11-08 | `9b303da` | feat(UC1): registration, login, refresh sessions, email verification and password reset | Hussain | owned | UC1 auth API |
| 2026-11-08 | `d19ab96` | docs(spec): record provisional decisions P-01 and P-02 | Abdulla | shared | Decisions log |
| 2026-11-08 | `f248ff5` | feat(security): login lockout, refresh-token reuse detection, token versioning and auth rate limits | Abdulla | backup | Backup for Hussain: auth hardening (UC1) |
| 2026-11-08 | `7c416ed` | test(security): route policy test enforcing deny-by-default RBAC | Abdulla | backup | Backup for Hussain: RBAC route-policy test |
| 2026-11-08 | `e462c84` | fix(security): enumerate routes per router so the policy test sees every endpoint | Abdulla | backup | Backup for Hussain: RBAC route-policy test |
| 2026-11-08 | `c0a4240` | feat(UC2): batched availability matrix aggregation (courts x slots per business day) | Abdulla | backup | Backup for Ziyad: availability matrix aggregation (UC2) |
| 2026-11-08 | `8ea230d` | feat(UC2): club search, details, availability endpoints, Hot rule and nearest-time alternatives | Ziyad | owned | UC2 search + availability API |
| 2026-11-08 | `51920a1` | feat(UC3): simulated card gateway with signed card tokens (only the test card is approved) | Abdulla | owned | UC3 simulated payments gateway |
| 2026-11-08 | `be6c2d8` | feat(UC7): in-app notifications with after-commit email delivery and preferences | Hussain | owned | UC7 notifications API |
| 2026-11-08 | `035fc01` | feat(UC4): cost split in fils with leftover to the booker and roster recalculation | Abdulla | owned | UC4 cost split |
| 2026-11-08 | `dc838d8` | feat(UC3): booking transaction with double-booking guard, daily limit, card charge, idempotency, ICS and share link | Abdulla | owned | UC3 booking transaction (T1) |
| 2026-11-08 | `f1f91cd` | test(UC3): 50 concurrent booking requests for one slot, exactly one succeeds | Abdulla | backup | Backup for Ziyad: booking-race Pytest (NFR03) |
| 2026-11-08 | `fe3cc20` | style(backend): reformat to a 120-character line length | Abdulla | shared | Backend formatting |
| 2026-11-08 | `7130b89` | feat(UC4): invitations, share payments, paid-at-club marks, email invites and invite search | Abdulla | owned | UC4 invitations + split payments |
| 2026-11-08 | `cea873a` | feat(UC5): cancellation with deadline, late flag, refunds and waitlist alerts | Abdulla | owned | UC5 cancellation + refunds |
| 2026-11-08 | `f894d99` | feat(UC6): waitlist join/leave/list with full-slot rules, plus booking flow tests | Abdulla | owned | UC6 waitlist + flow tests |
| 2026-11-08 | `943603d` | Manager club settings API: profile, hours, pricing, special days, courts, blocks (UC9) | Ziyad | owned | backend: manager settings API |
| 2026-11-08 | `4858f4f` | Seed v2: deterministic demo dataset from the design, plus app.cli (setup-db, seed) | Abdulla | owned | database: seed v2 + cli |
| 2026-11-08 | `1d14310` | k6 race and read-load scripts with a load-fixture command | Ziyad | owned | load: k6 race + load |
| 2026-11-08 | `24206fc` | Ledger rebuild and integrity check, encrypted hourly backup workflow | Abdulla | backup | backup for Hussain: backup.yml + ledger rebuild |
| 2026-11-08 | `8d3aee9` | Backup and restore scripts with a verified restore drill | Hussain | owned | database: backup.sh, restore.sh, drill |
| 2026-11-08 | `13a65ee` | Trust X-Forwarded-For only from configured proxies | Abdulla | owned | security: client IP behind proxies |
| 2026-11-08 | `0b45411` | P1 done: tick build plan, fill traceability | Abdulla | shared | plan: P1 close-out |
| 2026-11-08 | `0eb1390` | Merge P1: backend core | Abdulla | shared | merge: P1 backend core |
| 2026-11-08 | `c977c2c` | Design tokens, self-hosted fonts and text styles | Hussain | owned | frontend: tokens, fonts, base styles |
| 2026-11-08 | `81b5c22` | Motion presets with a reduced-motion fade | Abdulla | backup | backup for Hussain: motion presets |
| 2026-11-08 | `0fff326` | UI primitives: buttons, chips, segmented, fields, stars, KPI tiles, bars | Hussain | owned | frontend: UI primitives |
| 2026-11-08 | `9a7600d` | Sheet, Toast and CardInput | Abdulla | backup | backup for Hussain: Sheet, Toast, CardInput |
| 2026-11-08 | `3b43f30` | API client with silent refresh, auth context and query keys | Hussain | owned | frontend: API client, auth context |
| 2026-11-08 | `1ccf741` | Page transitions and the reduce-motion preference | Abdulla | backup | backup for Hussain: page transitions, reduced motion |
| 2026-11-08 | `eeb4876` | App shell: top nav and bottom tabs, guards, routes, 404 and UI gallery | Hussain | owned | frontend: AppShell, guards, router, gallery |
| 2026-11-08 | `89f0785` | Record toast colour decision and UI-kit challenges | Abdulla | shared | docs: decisions + challenges |
| 2026-11-08 | `005694c` | Keep the button label accessible while loading | Hussain | owned | frontend: a11y fix from axe |
| 2026-11-08 | `8463931` | P2 done: tick build plan | Abdulla | shared | plan: P2 close-out |
| 2026-11-08 | `6a5612a` | Merge P2: tokens and UI kit | Abdulla | shared | merge: P2 UI kit |
| 2026-11-08 | `3860719` | 3D court: real-dimension court, textures, studio light, players and rally, camera rig | Hussain | owned | 3D: court, players, rally, camera |
| 2026-11-08 | `4095970` | 3D picker and celebration modes | Abdulla | backup | backup for Hussain: picker + celebrate |
| 2026-11-08 | `a74badd` | CourtScene: hero, picker and celebrate in one component | Hussain | owned | 3D: CourtScene + hero mode |
| 2026-11-08 | `942976e` | CourtCanvas: lazy WebGL with poster, fallbacks, DPR cap and visibility pause | Abdulla | backup | backup for Hussain: CourtCanvas perf/fallback layer |
| 2026-11-08 | `5b02723` | Court poster rendered from the hero scene | Hussain | owned | 3D: poster |
| 2026-11-08 | `f08cad4` | P3 done: decisions, challenges, tick build plan | Abdulla | shared | plan: P3 close-out |
| 2026-11-08 | `e9856a5` | Merge P3: 3D court | Abdulla | shared | merge: P3 3D court |
| 2026-11-08 | `85812ff` | Club stats for the splash and the public reviews list | Ziyad | owned | backend: /clubs/stats, /clubs/{slug}/reviews |
| 2026-11-08 | `3f4fc70` | Splash, onboarding, log in, register, forgot/reset password and verify email | Hussain | owned | frontend: 1a-1c + account link screens |
| 2026-11-08 | `a559555` | Waitlist sheet and booking types | Abdulla | owned | frontend: waitlist sheet |
| 2026-11-08 | `f8db386` | Chips at the design height | Hussain | owned | frontend: chip size fidelity |
| 2026-11-08 | `97fb092` | Find a court: URL filters, 30-minute time chips, club cards, nearest times | Ziyad | owned | frontend: 1d Find a court |
| 2026-11-08 | `d69aa9e` | Club page: one selection shared by the 3D picker, slot tiles, court chips and the availability grid; 15 s polling; sticky bar; reviews | Ziyad | owned | frontend: 1e Club page |
| 2026-11-08 | `49a0d75` | Session fixes: guards stop redirecting from exiting pages; single-flight start-up refresh; trust loopback dev origins | Hussain | owned | frontend: guards, session refresh; backend dev origins |
| 2026-11-08 | `ed7f01a` | frontend: 1f Who's playing with invites, exact split, pay modes, payment and slot-taken sheets | Abdulla | owned | frontend: 1f Who's playing + Payment / Slot just taken sheets |
| 2026-11-08 | `13c3ea2` | frontend: WhatsApp share sheet | Hussain | owned | frontend: WhatsApp sheet |
| 2026-11-08 | `b1349f2` | frontend: 1g Booking confirmed with celebration, ticket, calendar download and share | Abdulla | owned | frontend: 1g Confirmation |
| 2026-11-08 | `40c111e` | CourtCanvas keeps the caller's position class; poster fetchpriority reaches the DOM | Abdulla | backup | backup for Hussain: CourtCanvas sizing and poster priority |
| 2026-11-08 | `e19ef7c` | E2E: reseeding global setup, helpers, acceptance 3-6 with axe on club and checkout | Abdulla | backup | E2E acceptance 3-6 + harness |
| 2026-11-08 | `dcf3f5a` | E2E acceptance 1-2: splash poster and one tap to play, filters in the URL | Hussain | owned | E2E acceptance 1-2 |
| 2026-11-08 | `2e2d634` | Club page review fixes: grid keeps one tab stop when it shrinks; reviews sheet pages with the cursor | Ziyad | owned | frontend: 1e self-review fixes |
| 2026-11-08 | `bc3f99c` | Checkout: the idempotency key follows the request body, so a changed retry never reuses it | Abdulla | owned | frontend: 1f self-review fix |
| 2026-11-08 | `e35e872` | Bundle check measures what index.html loads, not every lazy chunk | Abdulla | owned | CI: bundle budget check |
| 2026-11-08 | `73291ba` | Merge P4: player booking flow (find, club page, checkout, confirmation, E2E 1-6) | Abdulla | owned | merge P4 |
| 2026-11-08 | `3e7e3a4` | Jobs loop: auto-complete, payment reminders, invite expiry, waitlist close; lifespan task plus lazy runs | Abdulla | owned | backend: jobs loop |
| 2026-11-08 | `d6a3d1d` | Review prompts: each player on a completed booking is asked once, within 30 days | Hussain | owned | backend: review prompts job |
| 2026-11-08 | `72e4611` | Reviews API: eligibility, once per player, rating updated in the same transaction, edit, delete, report | Hussain | owned | backend: reviews (UC8) |
| 2026-11-08 | `0e2f8da` | Me API: edit profile, change password (other devices signed out, fresh session here), preferences | Hussain | owned | backend: /me profile, password, preferences |
| 2026-11-08 | `913a944` | Delete account (BR-112): blocked by upcoming bookings as booker, otherwise anonymised in one transaction | Abdulla | backup | backend: delete account (BR-112) |
| 2026-11-08 | `a5f31ae` | frontend: 1h My bookings with cash marks, pay remaining or my share, invite, leave, cancel sheet, waitlists, past ratings | Abdulla | owned | frontend: 1h My bookings + cancel sheet |
| 2026-11-08 | `9fe6d24` | fix(notifications): freed-slot alerts link straight into checkout with the court number | Abdulla | owned | backend: slot_freed deep link |
| 2026-11-08 | `83e06a7` | frontend: 1i Alerts with invite accept/decline, freed slots, prompts, mark read, and polling toasts | Hussain | owned | frontend: 1i Alerts + unread toasts |
| 2026-11-08 | `2229753` | frontend: 1j Review (post, edit, delete) and Report on club reviews; star words match the design | Hussain | owned | frontend: 1j Review + report |
| 2026-11-08 | `a7c5984` | frontend: Me screen with profile, password, email and motion switches, log out | Hussain | owned | frontend: Me screen |
| 2026-11-08 | `122b8bc` | frontend: delete account sheet (BR-112), privacy notice and terms pages | Abdulla | backup | frontend: delete account + privacy/terms |
| 2026-11-08 | `8fd3341` | frontend: /b/:code shared booking and /invite/:token claim; invite email prefilled via navigation state | Abdulla | owned | frontend: shared booking + invite claim |
| 2026-11-08 | `3c9cc01` | Email templates per event: spec subjects, one button to the right screen | Hussain | owned | backend: email templates for all events |
| 2026-11-08 | `2906a0e` | test(e2e): cancellation refunds and waitlist race (AC7, AC8) | Abdulla | backup | e2e cancel/waitlist |
| 2026-11-08 | `a7cf09d` | test(e2e): reviews AC9 and robust splash poster timing | Hussain | owned | e2e reviews/splash |
| 2026-11-08 | `9b855b9` | Merge P5: bookings, alerts, reviews, account | Abdulla | owned | merge P5 |
| 2026-11-08 | `71d4885` | feat(manager): today grid, check-in and status changes, walk-ins, no-show flags, club cancel | Ziyad | owned | manager today API |
| 2026-11-08 | `3229eb0` | feat(manager): weekly reports with deltas, peak hours, occupancy by court and CSV export | Abdulla | backup | manager reports API |
| 2026-11-08 | `868e03d` | feat(manager): Today screen with live 3D floor, KPIs, no-show flags, schedule, status and walk-in sheets | Ziyad | owned | 1p Today |
| 2026-11-08 | `fc070a8` | feat(manager): Reports screen with week selector, KPI deltas, peak hours, occupancy bars and CSV export | Ziyad | owned | 1q Reports |
| 2026-11-08 | `3bdd96e` | feat(manager): club settings for profile, courts, special days, maintenance and policies with version-conflict sheet and resubmit | Ziyad | owned | club settings UI |
| 2026-11-08 | `ec52c1f` | feat(manager): hours and slots with live slot preview and conflict sheet; pricing bands with week preview | Abdulla | backup | hours/pricing UI |
| 2026-11-08 | `cc5801c` | test(e2e): manager hours and slot preview reach the club page without breaking bookings (AC10) | Ziyad | owned | e2e AC10 |
| 2026-11-08 | `9527eea` | docs: P6 traceability and challenges | Abdulla | owned | docs P6 |
| 2026-11-08 | `f667931` | docs: P6 provisional decisions and open question | Abdulla | owned | decisions P6 |
| 2026-11-08 | `1e3ef45` | Merge P6: manager today, reports and club settings | Abdulla | owned | merge P6 |
| 2026-11-08 | `2f18f11` | fix(manager): settings return only the rejection reason and note, not the admin id | Ziyad | owned | rejection output fix |
| 2026-11-08 | `e9a3c48` | feat(admin): club approval lifecycle, users and roles, review moderation and audit log API | Hussain | owned | admin API |
| 2026-11-08 | `1852f4d` | feat(admin): admin console with club approval, users and roles, reported reviews and audit log | Hussain | owned | admin console UI |
| 2026-11-08 | `47b7309` | test: longer async waits for lazy routes under load | Abdulla | owned | test timeouts |
| 2026-11-08 | `268aa24` | fix(manager): one full stop after the rejection reason | Ziyad | owned | rejection text |
| 2026-11-08 | `bec5679` | test(e2e): admin reject, manager resubmit, approve makes the club searchable (AC11) | Hussain | owned | e2e AC11 |
| 2026-11-08 | `d4d3ad8` | docs: P7 traceability, decisions and challenges | Abdulla | owned | docs P7 |
| 2026-11-08 | `3a42a7b` | Merge P7: admin console | Abdulla | owned | merge P7 |
| 2026-11-08 | `75241c9` | feat(3d): soft contact shadow under the hero and confirmation court | Hussain | owned | 3D polish |
| 2026-11-08 | `a846e0a` | feat(ui): list stagger on bookings, alerts and admin cards; reduced-motion audit | Hussain | owned | motion set |
| 2026-11-08 | `13a0cac` | fix(a11y): arrow-key radio groups for time and court, headings in every state, focusable scroll regions, audit contrast | Hussain | owned | a11y fixes |
| 2026-11-08 | `e686af4` | test(e2e): keyboard-only booking and axe sweep of every route (AC12) | Hussain | owned | e2e AC12 + axe |
| 2026-11-08 | `8865274` | docs: README with setup, versions, demo accounts and maintenance; changelog; Dependabot; E2E in CI without rate limits | Abdulla | owned | README/CHANGELOG |
| 2026-11-08 | `5763b57` | perf(3d): phones start on the light tier; Lighthouse mobile evidence | Hussain | owned | Lighthouse |
| 2026-11-08 | `a5b2565` | docs: coverage evidence (backend 89 %, frontend 70 %) | Ziyad | owned | coverage evidence |
| 2026-11-08 | `162f49d` | docs(load): k6 race re-check on the release code | Ziyad | owned | k6 race recheck |
| 2026-11-08 | `9c57e21` | fix(security): refuse backslash and control characters in post-login return paths | Abdulla | owned | safeNext fix |
| 2026-11-08 | `c151cd5` | feat(security): security headers on API responses, production headers on preview; ZAP, audits and headers evidence | Abdulla | owned | security headers + scans |
| 2026-11-08 | `511f3f4` | fix(a11y): pass W3C validation and record axe/W3C evidence | Hussain | owned | Lighthouse, axe, WAVE, W3C runs + fixes |
| 2026-11-08 | `2a5ebf5` | docs(a11y): record W3C CSS validation result | Hussain | owned | Lighthouse, axe, WAVE, W3C runs + fixes |
| 2026-11-08 | `040baca` | docs(usability): add NFR06 test protocol, SUS form and results sheet | Hussain | owned | Usability test (3+ users, SUS) |
| 2026-11-08 | `de78bf6` | test(privacy): prove phones only reach the booking club and admins | Ziyad | owned | k6 load (NFR02) + integration coverage to target |
| 2026-11-08 | `44de742` | docs(trace): fill requirement traceability and record P8 decisions | Abdulla | owned | Fill 12 and 03-requirements traceability |
| 2026-11-08 | `6d8948a` | docs: point README and changelog at the P8 evidence | Abdulla | owned | README, CHANGELOG |
| 2026-11-09 | `de8ab1a` | fix(motion): stop page transitions widening the page on phones | Abdulla | backup | page transitions |
| 2026-11-09 | `eb8a9b3` | test(e2e): name each axe scan by route and record the release E2E run | Hussain | owned | Acceptance 12 (keyboard-only) + axe sweep |
| 2026-11-09 | `850f027` | fix(bookings): a cancelled booking shows each player's refund instead of what they owe | Abdulla | owned | 1h My bookings (cancelled card) |
| 2026-11-09 | `9777631` | fix(play): next game skips cancelled games; empty state says when nothing is open | Ziyad | owned | 1d Find a court |
| 2026-11-09 | `51f6354` | fix(api): field validation errors read as plain sentences | Ziyad | owned | error envelope |
| 2026-11-09 | `5d7db37` | docs: record the hands-on release walkthrough, its fixes and decision P-24 | Abdulla | shared | release walkthrough |
| 2026-11-09 | `8c2722e` | docs: final E2E results, NFR07, P8 ticked | Abdulla | shared | P8 close-out |
| 2026-11-09 | `ff3f89b` | Merge P8: polish, audits and release | Abdulla | shared | merge P8 |
| 2026-11-09 | `463aaa5` | chore(release): v1.0 | Abdulla | shared | release v1.0 |
| 2026-11-09 | `9443467` | docs: log the v1.0 release commit | Abdulla | shared | Release |
| 2026-11-09 | `bc085e1` | feat(api): serve the built frontend from the API process | Abdulla | owned | Self-hosting: SPA served by the API |
| 2026-11-09 | `9e260c7` | build(deploy): self-hosted production image and compose stack | Abdulla | owned | Self-hosting: image + compose stack |
| 2026-11-09 | `e97527a` | ci: smoke-test the production image and publish releases to GHCR | Abdulla | owned | Self-hosting: CI image test + release |
| 2026-11-09 | `aac21f9` | docs: self-hosting runbook and spec updates (T17) | Abdulla | owned | Self-hosting docs (T17) |
| 2026-11-08 | `1412227` | docs: organize documentation by course (on GitHub only; its layout is not kept, see the merge below) | Abdulla | shared | Docs |
| 2026-11-09 | `fc71633` | docs: log the self-hosting commits and the GitHub-only docs commit | Abdulla | shared | Ownership log |
| 2026-11-09 | `a349bd0` | merge: keep the current docs layout over origin/main's per-course reorganisation | Abdulla | shared | Merge GitHub main (layout kept) |
| 2026-11-09 | `9229f79` | ci: pin runners to Ubuntu 24.04 and fail fast when MongoDB doesn't start | Abdulla | owned | CI fixes (runner, pnpm, gitleaks) |
| 2026-11-09 | `3ac58b4` | ci: run MongoDB 7.0 on the runners, fix pnpm setup, secret-scan and format | Abdulla | owned | CI fixes (MongoDB 7.0 in CI) |
| 2026-11-09 | `3a3c035` | docs: getting-started and hosting guides | Abdulla | owned | Getting-started + hosting guides |
| 2026-11-09 | `d2df2c0` | test(e2e): run each axe route in its own context; poster path in Firefox | Abdulla | owned | E2E fix (Firefox axe crash) |
| 2026-11-09 | `5c77fa3` | Merge PR #1: PadelHub v1.0, full app, tests and self-hosting | Abdulla | shared | Merge PR #1 into main |
| 2026-11-11 | `ab056ef` | fix: 3D picker recovery, steady Continue bar, password policy, login limits, profile pictures | Abdulla | owned | Team-testing fixes (P-26–P-28, FR24) |
| 2026-11-11 | `03fbba9` | Play tab: court band, net seam, quick-book modules, heatmap | Abdulla | owned | Play tab design update (P-29) |
| 2026-11-11 | `990e7c0` | ci: allowlist the made-up password in the password-policy test for the secret scan | Abdulla | owned | CI secret-scan allowlist |
| 2026-11-11 | `bc5f88b` | Merge PR #8: team-testing fixes and Play tab redesign | Abdulla | shared | Merge PR #8 into main |
| 2026-11-11 | `0e8dbac` | ci: run the browser tests only when started by hand | Abdulla | owned | CI: E2E manual-only (P-30) |
| 2026-11-11 | `5ea9266` | Merge PR #9: run the browser tests only when started by hand | Abdulla | shared | Merge PR #9 into main |
| 2026-11-11 | `05c2d9c` | deploy: publish the app on loopback for a tunnel, Caddy behind a profile, harden the app container | Abdulla | owned | Deploy stack for the Cloudflare Tunnel (P-31) |
| 2026-11-11 | `fb18783` | ci: deploy automatically through a self-hosted runner after CI passes on main | Abdulla | owned | Automatic deployment (P-31) |
| 2026-11-11 | `e17f816` | Merge PR #10: automatic deployment through a self-hosted runner | Abdulla | shared | Merge PR #10 into main |
| 2026-11-15 | `37c359e` | docs: README install guide with versions, download links, deployment and maintenance | Abdulla | owned | README: install guide, versions, deployment, maintenance |
| 2026-11-15 | `b791fb0` | docs: trace every use case, FR and NFR to code and tests | Abdulla | shared | Requirements traceability (all owners' features) |
| 2026-11-15 | `fe96105` | docs: update test counts and coverage to the 15 Nov measurement | Abdulla | shared | Coverage evidence, P-25, challenges log |
| 2026-11-15 | `cda9966` | docs: align spec and guides with the live setup and the code | Abdulla | shared | Spec and guide drift (hosting, security, data model, decisions) |
| 2026-11-15 | `fbad274` | docs: fill in the commit ownership totals | Abdulla | shared | Docs |
| 2026-11-15 | `926b2e2` | feat(db): drop the four indexes no query uses and pin the index set | Abdulla | owned | Data model: index audit (P-33) |
| 2026-11-15 | `781c8cf` | feat(backup): encrypt backup archives when a passphrase is set and add an off-site hook | Abdulla | backup | Backup for Hussain: encrypted backups, off-site hook, restore of .enc (P-34) |
| 2026-11-15 | `eeb1474` | perf(frontend): load 3D after the page settles, smaller first bundle, no layout shift, accessible names | Abdulla | backup | Backup for Hussain: Lighthouse, CLS, WCAG 2.5.3, W3C fixes, robots.txt (P-36) |
| 2026-11-15 | `8bbbe80` | fix(api): enforce the default rate limit, charge cards once, no booking write skew, safe duplicate requests | Abdulla | owned | Security and transactions: default rate limit, Retry-After, HEAD, idempotent duplicates, ChargeOnce, write-skew fence (P-37, P-38, P-42) |
| 2026-11-15 | `eca351b` | feat(db): least-privilege role for the API user and no server-side JavaScript | Abdulla | owned | Data model / self-hosting: padelhubApp role, --noscripting (P-35, P-39) |
| 2026-11-15 | `e48f9b3` | ci: move the GitHub Actions to versions that run on Node 24 | Abdulla | owned | CI: action versions for Node 24 |
| 2026-11-15 | `90a5ce7` | feat(backup): one-collection restore; document the oplog choice, scaling MongoDB and the zip install | Abdulla | backup | Backup for Hussain: single-collection restore, oplog decision (P-40), scaling notes (P-41), README zip path |
| 2026-11-15 | `52ebeac` | docs: course deliverables for COSC 412 and COSC 485 with shared evidence, diagrams and facts | Abdulla | shared | Course deliverables (both courses) |
| 2026-11-15 | `b4ab6e3` | ci: allow the double-tap idempotency key in the booking test | Abdulla | owned | CI secret-scan allowlist (gitleaks) |
| 2026-11-15 | `94f39f2` | Merge PR #11: rubric fixes, docs and course deliverables | Abdulla | shared | Merge PR #11 into main |
| 2026-11-15 | `2bfe099` | fix(frontend): keep unsaved club settings edits when the data refetches | Abdulla | backup | Backup for Ziyad: manager settings keep unsaved edits |
| 2026-11-16 | `f539cfc` | fix(play): no layout shift with no free courts or while the player modules load | Abdulla | owned | Play tab (P-29): CLS in the empty and signed-in states |
| 2026-11-16 | `0d1d72a` | fix(api): walk-ins take the booking fence so they can't skew with blocks or schedule changes | Abdulla | backup | Backup for Ziyad: walk-in write skew (P-38 fence for UC10 walk-ins) |
| 2026-11-16 | `6c95328` | fix(api): refund a card only when its transaction really rolled back | Abdulla | owned | UC3 payments: ambiguous commit before a ChargeOnce void (P-37) |
| 2026-11-16 | `11a1994` | build: publish the dev stack's database, mail catcher and API on loopback only | Abdulla | owned | Docker: dev ports on 127.0.0.1 |
| 2026-11-16 | `b8292f2` | docs: deliverables after the second review, requirement statuses, deadlines and the 1.1.0 changelog | Abdulla | shared | Course deliverables, requirements, deadlines, changelog |
| 2026-11-16 | `9acece3` | Merge the updated deliverables into the 1.1 release | Abdulla | shared | Merge |
| 2026-11-16 | `c0ae15a` | docs: ownership rows for the 1.1 release commits | Abdulla | shared | Docs |
| 2026-11-16 | `2846050` | Merge PR #12: 1.1 fixes and final deliverables | Abdulla | shared | Merge |
| 2026-11-16 | `19f7117` | docs: final deliverables for release 1.1 with the 16 Nov evidence | Abdulla | shared | Course deliverables, evidence |
| 2026-11-16 | `21242cc` | Merge PR #13: final deliverables for release 1.1 | Abdulla | shared | Merge |
| 2026-11-16 | `c62045b` | chore: keep internal review notes out of the repository | Abdulla | shared | Repo hygiene |
| 2026-11-16 | `5f292b0` | Merge PR #14: keep internal review notes out of the repository | Abdulla | shared | Merge |
| 2026-11-16 | `a10b7af` | docs: deliverables status and team handover list | Abdulla | shared | Course deliverables, handover |
| 2026-11-16 | `6d6237f` | Merge PR #26: deliverables status and team handover list | Abdulla | shared | Merge |
| 2026-11-16 | `f0a2fca` | docs: deliverable fixes from the third rubric review | Abdulla | shared | Course deliverables |
| 2026-11-16 | `78bdb4e` | Merge PR #27: deliverable fixes from the third rubric review | Abdulla | shared | Merge |
| 2026-12-06 | `a66f180` | docs: one combined poster and demo script for both courses | Abdulla | shared | Course deliverables: poster |
| 2026-12-06 | `16d48a7` | Merge PR #28: one combined poster and demo script for both courses | Abdulla | shared | Merge |
| 2026-12-06 | `463dc96` | docs: trifold 48x36 in poster for the CEC poster session, offline demo script | Abdulla | shared | Course deliverables: poster |
| 2026-12-06 | `6c8f32d` | Merge PR #29: trifold poster and offline demo script | Abdulla | shared | Merge |

## Totals by owner

Counted from the 195 rows above (up to `6c8f32d`, 6 Dec 2026). The commit that adds these totals is listed by the next commit, so recount when you add rows.

| Owner | Owned | Backup | Shared | Total |
|---|---|---|---|---|
| Abdulla | 59 | 25 | 52 | 136 |
| Ziyad | 21 | — | — | 21 |
| Hussain | 38 | — | — | 38 |
| **All** | **118** | **25** | **52** | **195** |

"Backup" rows are Abdulla's work inside a teammate's area (spec/14 rule 5); "shared" rows are groundwork (spec, docs, CI, merges).
