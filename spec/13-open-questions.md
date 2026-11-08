# 13 · Open Questions and Risks

Everything needed to start building is decided ([00](00-decisions.md)). These items don't block P0–P2 but need an answer before the phase noted.

## Questions for you

| # | Question | Needed by | Default if no answer |
|---|---|---|---|
| Q1 | **Team buy-in.** Do Ziyad and Hussain agree to D1 (simulated card payments), D4 (manager-set slot grid) and D7 (review per player)? | Before 412 PR2 (19 Nov) | Proceed; explain in PR2 |
| Q1b | **Commit identities.** Ziyad's and Hussain's GitHub commit emails (noreply) and their OK to commit under their names ([14](14-team-workflow.md)). Which path: they commit prepared work themselves, or author-only? | Before the first commit in their areas (P0) | Nothing is committed under their names until answered |
| Q2 | **Figma.** 485 PR2 brief and rubric explicitly ask for an interactive Figma prototype. This design is HTML from Claude Design. Has the instructor accepted it, or should key screens be rebuilt/imported into Figma? | 485 PR2 (not posted yet) | Ask the instructor; worst case import screenshots + flows into Figma |
| Q3 | **Instructor OK with simulated payments** given the SRS said "no online payments"? | 485 final | Present as a scope extension with a clear "simulated, no real money" label |
| Q4 | **Domain / URLs.** The share message in the design uses `padelhub.bh/b/CODE`. Real host = Vercel URL unless you buy a domain | P5 | Vercel URL from `APP_BASE_URL` |
| Q5 | **Email sender.** Which Gmail account sends emails (app password needed)? | P1 | Team Gmail created for the project |
| Q6 | **Club photos.** Real photos of the 5 clubs (with permission) or placeholders? | P8 | Striped placeholders + generic padel photos (licence-free) |
| Q7 | **Atlas tier.** Free M0 has no snapshots/PITR; the backup story then relies on `mongodump`. OK? | P1 | Yes; document snapshots as the production plan |
| Q8 | **Arabic.** Any need for an Arabic UI before the demo? | — | No (out of scope); RTL-safe CSS only |

## Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Deadline crunch: 412 PR2 in 11 days needs backend + evidence | High | Backend first (P1); P3 3D time-boxed; mock data for UI while backend lands |
| 3D vs Lighthouse ≥ 90 mobile | Medium | Poster LCP, lazy chunk, budgets in CI; fall back to poster on low-end devices |
| WebGL contexts / memory on phones | Medium | One Canvas per page, dispose, demand frameloop, visibility pause |
| Render free tier cold starts (30–60 s) | Medium (demo) | UptimeRobot ping, open site before demos, show a friendly "waking up" state on first API call |
| Transactions need a replica set locally | Low | Docker single-node replica set; CI service container |
| Gmail SMTP limits / spam folder | Low | After-commit sending, failures logged; in-app always works |
| Scope size (13 screens + 8 new) for one builder | High | Strict phase order, MoSCoW: Should items (invite search by email for non-users, special days prices, report deltas, photoreal 3D) can slip to P8 |
| Owners must explain code they didn't write (demos, Q&A) | Medium | Owner reviews and approves every PR in their area; each owner rehearses their demo segment |
