# 14 · Team Workflow and Commit Attribution

How the work is split, who each commit is attributed to, and how Abdulla's backup work is shown. Agreed with the course instructors: each member's assigned work is committed under that member's name, regardless of who wrote it, and the team uses Claude Code openly.

## People

| Member | ID | Role (485 SRS) | GitHub | Commit email |
|---|---|---|---|---|
| Abdulla Madan | S2400025 | Security & DevOps lead; **backup for Hussain and Ziyad** | Amadan04 | `209387384+Amadan04@users.noreply.github.com` |
| Ziyad Alhajri | F2300078 | Team lead, backend & database lead | _TBD_ | _TBD (GitHub noreply)_ |
| Hussain Humood | F2300100 | Frontend & QA lead | _TBD_ | _TBD (GitHub noreply)_ |

Nothing is committed under Ziyad's or Hussain's name until their email is filled in above and they've said OK.

## Commit rules

1. **One owner per commit.** A commit touches only one owner's work. If a change spans owners (e.g. an endpoint and its screen), split it into separate commits.
2. **Author = the owner** of that item in the ownership table below.
3. **Two ways to commit a teammate's item:**
   - **A. Owner commits it:** the prepared work is pushed to a branch (or sent as a patch); the owner pulls it, commits as themselves and pushes from their own account.
   - **B. Author-only:** Abdulla commits with `git commit --author="Name <email>"`. The **committer field is never changed**; it stays Abdulla.
4. **Abdulla's backup work** in Ziyad's or Hussain's areas is committed **under Abdulla's own name**, as separate commits. It's listed as "Backup (Abdulla)" in the tables below and in the reports.
5. **Shared groundwork** (spec, scaffold, CI, Docker, deploy, seed, release) is Abdulla's (DevOps lead).
6. **No Claude co-author or "Generated with Claude Code" lines** in commits or PRs.
7. Conventional commits with the use-case tag: `feat(UC2): club search filters`, `test(UC3): booking race`, `docs(spec): …`.
8. Branch per use case or phase item: `feat/uc2-search`, `feat/uc3-checkout`. PRs into `main`; the **owner reviews and approves** each PR for their area (C1 evidence), CI green before merge.

## Ownership

Based on the COSC 485 SRS (§4.1, §7) and the COSC 412 proposal (§6.1). Items new in this spec are assigned to the closest owner.

| Area | Owner (author) | Backup work (Abdulla, own name) |
|---|---|---|
| Repo, CI, Docker, Vercel/Render/Atlas, `.env`, release, README | **Abdulla** | — |
| Data model, `setup_db.py`, validators, indexes, seed v2 | **Abdulla** (412 data modelling lead) | — |
| UC1 Register/log in, auth flows, guards, verify/reset screens | **Hussain** | Backend auth service hardening: refresh rotation + reuse detection, lockout (security lead) |
| UC2 Search & availability (API + Find a court + Club page) | **Ziyad** | Availability matrix aggregation + indexes (412 aggregations) |
| UC3 Book, double-booking guard, checkout, **simulated payments** | **Abdulla** | — |
| UC4 Invites & cost split | **Abdulla** | — |
| UC5 Cancel + refunds | **Abdulla** | — |
| UC6 Waitlist | **Abdulla** | — |
| UC7 Notifications, email templates, WhatsApp share, Alerts screen | **Hussain** | SMTP email service + after-commit sending (Abdulla set up SMTP) |
| UC8 Reviews | **Hussain** | — |
| UC9 Club settings (courts, hours/slots, pricing, special days, maintenance) | **Ziyad** | Club settings screens: Hours & slots and Pricing forms (frontend backup for Ziyad) |
| UC10 Manager Today + Reports + CSV | **Ziyad** | Reports aggregations (occupancy, no-show, peak hours, revenue) — 412 "aggregations" |
| UC11 Admin console + audit log | **Hussain** | Audit logging inside transactions (backend, security) |
| Design system: tokens, fonts, UI kit, AppShell, motion | **Hussain** | Motion presets + reduced-motion system; Sheet/Toast/CardInput primitives |
| 3D court (R3F port) | **Hussain** | Picker and celebrate modes, performance/fallback layer |
| Splash, onboarding, Me | **Hussain** | Me → delete account + privacy (NFR11, security) |
| Backup/restore scripts, restore drill | **Hussain** (412 backup owner) | `backup.yml` GitHub Action + encryption (DevOps) |
| RBAC, input validation, injection middleware | **Hussain** (412 auth/RBAC owner) | RBAC route-policy test, ZAP/audit runs (security lead) |
| Transactions & concurrency, k6 | **Ziyad** | Booking-race Pytest (part of UC3) |
| Testing: Playwright, Lighthouse, axe, W3C, Vitest | **Hussain** | E2E for UC3–UC6 flows |
| Integration tests (backend), k6 load | **Ziyad** | Tests for UC3–UC6 endpoints |
| Security audit (ZAP, dependency audits, headers) | **Abdulla** | — |
| Final reports, poster compilation | **Abdulla** (compiles) | sections by each owner |

Adjust this table if the team agrees a different split; update it **before** committing work under the new owner.

## How it appears in the reports

- Team contribution section (both courses): each member's owned use cases and areas from the table, plus a line for backup work, e.g. *"Abdulla, as backup for both members, implemented the availability and reports aggregations, the club-settings Hours & Pricing forms, the 3D picker/celebration modes and the email service; the team used Claude Code throughout, as agreed with the instructors."*
- Each owner presents and answers questions on their owned areas in the demos, so they review every PR in their area before it's merged.
