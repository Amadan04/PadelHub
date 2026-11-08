# 14 · Team Workflow and Commit Ownership

How the work is split, how commits are made, and how each commit's intended owner is tracked.

## Commit rules

1. **Every commit is made under Abdulla's identity** (`Abdulla Madan <209387384+Amadan04@users.noreply.github.com>`). Teammates' names are never used as author or committer.
2. **Each commit has an owner:** the member whose assigned work it is (table below). The owner is recorded in two places:
   - an `Owner:` trailer at the end of the commit message, e.g. `Owner: Hussain (UC1)`, `Owner: Ziyad (UC2)`, `Owner: Abdulla (UC3)`, `Owner: Abdulla (backup for Hussain)`
   - a row in [docs/commit-ownership.md](../docs/commit-ownership.md), added in the same commit
3. **One owner per commit.** If a change spans owners (e.g. an endpoint and its screen), split it into separate commits.
4. **Commit as work progresses:** at the end of every completed checklist item or coherent step in [11](11-build-plan.md), with CI-relevant checks passing locally. No giant end-of-phase commits.
5. **Backup work** (Abdulla helping in Ziyad's or Hussain's areas) is owned by Abdulla and marked `backup for <name>`.
6. **Shared groundwork** (spec, scaffold, CI, Docker, deploy, seed, release) is owned by Abdulla.
7. **No Claude co-author or "Generated with Claude Code" lines** in commits or PRs.
8. Conventional commit subjects with the use-case tag: `feat(UC2): club search filters`, `test(UC3): booking race`, `docs(spec): …`.
9. Branch per phase or use case (`feat/p1-auth`, `feat/uc3-checkout`), merged into `main` through PRs with CI green. Pushing to GitHub only when Abdulla asks.

List every commit with its owner:

```
git log --reverse --format="%h  %ad  %(trailers:key=Owner,valueonly,separator=)  %s" --date=short
```

## Ownership

Based on the COSC 485 SRS (§4.1, §7) and the COSC 412 proposal (§6.1). Items new in this spec are assigned to the closest owner. Build-plan items carry the same tags: **[A]** Abdulla · **[Z]** Ziyad · **[H]** Hussain · **[A·b]** Abdulla as backup.

| Area | Owner | Backup work (owner: Abdulla) |
|---|---|---|
| Repo, CI, Docker, Vercel/Render/Atlas, `.env`, release, README | **Abdulla** | — |
| Data model, `setup_db.py`, validators, indexes, seed v2 | **Abdulla** (412 data modelling lead) | — |
| UC1 Register/log in, auth flows, guards, verify/reset screens | **Hussain** | Auth hardening: refresh rotation + reuse detection, lockout |
| UC2 Search & availability (API + Find a court + Club page) | **Ziyad** | Availability matrix aggregation + indexes |
| UC3 Book, double-booking guard, checkout, simulated payments | **Abdulla** | — |
| UC4 Invites & cost split | **Abdulla** | — |
| UC5 Cancel + refunds | **Abdulla** | — |
| UC6 Waitlist | **Abdulla** | — |
| UC7 Notifications, email templates, WhatsApp share, Alerts | **Hussain** | SMTP email service + after-commit sending |
| UC8 Reviews | **Hussain** | — |
| UC9 Club settings (courts, hours/slots, pricing, special days, maintenance) | **Ziyad** | Hours & slots and Pricing screens |
| UC10 Manager Today + Reports + CSV | **Ziyad** | Reports aggregations |
| UC11 Admin console + audit log | **Hussain** | Audit logging inside transactions |
| Design system: tokens, fonts, UI kit, AppShell, motion | **Hussain** | Motion presets + reduced motion; Sheet/Toast/CardInput |
| 3D court (R3F port) | **Hussain** | Picker and celebrate modes, performance/fallback layer |
| Splash, onboarding, Me | **Hussain** | Delete account + privacy pages |
| Backup/restore scripts, restore drill | **Hussain** (412 backup owner) | `backup.yml` + encryption |
| RBAC, input validation, injection middleware | **Hussain** (412 auth/RBAC owner) | Route-policy test, ZAP/audit runs |
| Transactions & concurrency, k6 | **Ziyad** | Booking-race Pytest |
| Testing: Playwright, Lighthouse, axe, W3C, Vitest | **Hussain** | E2E for UC3–UC6 flows |
| Integration tests (backend), k6 load | **Ziyad** | Tests for UC3–UC6 endpoints |
| Security audit (ZAP, dependency audits, headers) | **Abdulla** | — |
| Final reports, poster compilation | **Abdulla** (compiles) | sections by each owner |

Change this table if the team agrees a different split, before committing work under the new owner.

## How it's used

- The team uses [docs/commit-ownership.md](../docs/commit-ownership.md) to see which work belongs to whom, for the contribution sections of the reports and for who presents what.
- Each owner reviews the work in their area and presents it in the demos, so they can answer questions on it.
