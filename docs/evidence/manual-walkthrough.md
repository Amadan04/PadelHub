# Manual walkthrough (release check)

9 Nov 2026, 01:00–01:25 Bahrain time. Done by hand in a real desktop Chrome window, against the production build on `vite preview` with the Docker stack and freshly reseeded data. It complements the automated Playwright runs ([`e2e.md`](e2e.md)): a person driving the app end to end and looking at every screen.

## Path

| Role | What was done | Result |
|---|---|---|
| Guest | Splash (3D hero), the 3 onboarding steps (camera moves), Let's go → Register | ✓ |
| New player | Registered "Layla Test" through the form; phone typed as `+973 3612 7788` | ✓ Stored as `36127788`; the password meter showed |
| | Opened the verification email in Mailpit, followed the link | ✓ "You're verified." |
| | Find a court: today, 19:00, Capital | ✓ 2 clubs: Juffair (2 free), Seef (Full · nearest times · Join waitlist); filters in the URL |
| | Club page: picked 19:00 and Court 3 | ✓ 3D picker, chips, grid and sticky bar stay in sync |
| | Invited Ali by username, split, paid my share with the test card | ✓ BHD 5.250 each, card formatting and brand detection, confirmation PH-VAP9 with 3D celebration |
| | My bookings, then cancelled more than 6 h ahead | ✓ Cancel sheet promises a full refund; booking cancelled |
| | Me: email notifications off, then reload | ✓ Saved |
| Manager (Saar) | Today: 3D floor, KPIs, two no-show flags, schedule; added a walk-in with a phone; opened its status sheet | ✓ Phone visible to the club (D15); check-in locked until 30 min before |
| | Reports | ✓ Week 46 · 8–14 Nov, KPIs with deltas, peak hours, occupancy by court, CSV |
| Admin | Approved Sitra Padel Yard; audit log | ✓ "6 clubs live"; every step of this walkthrough appears in the audit log |

## Found and fixed

| # | Problem | Fix |
|---|---|---|
| 1 | Registering with a reserved domain (`@example.test`) showed the raw validator text "value is not a valid email address: The part after the @-sign is a special-use…" | Field errors are now plain sentences ("Enter a valid email address."). Test `test_field_errors_read_as_plain_sentences` (`bfcaa29`) |
| 2 | At night the time defaults to 06:00, when no club is open, and the empty state said "Try 'All' governorates or clear the search" although both were already set | When the filters are already at their widest, it says "No club is open at 06:00 that day. Try a later time." (P-24, `b479454`) |
| 5 | After a full refund, the cancelled booking said "You · Owes" and "Ali · Invited · owes" | The API returns each player's refunded amount for cancelled bookings; the card shows "Refunded BHD 5.250" and never "owes" (`9477192`) |
| 6 | The "Next game" panel on Find a court showed the game that had just been cancelled | The panel uses the first *confirmed* upcoming game (`b479454`) |

Withdrawn after checking:
- **#3, the time row lost the selected chip.** My own scroll-wheel action over the row caused it; a scripted re-check keeps 19:00 in view.
- **#4, an empty left half on the confirmation page.** Sampled every 250 ms on a fresh load and after in-app navigation, the poster always shows until the 3D is ready. That screenshot had landed during the page's flip transition.

Not covered by this walkthrough: the 390 px phone layout. The Chrome window couldn't be made narrower than the desktop size. The phone layout is covered by the Chromium-mobile and WebKit-mobile Playwright projects (390 px), which pass.
