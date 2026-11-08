# Usability test: protocol (NFR06)

**Targets:** a new player finds a court and books it in **≤ 2 minutes**, and the mean **SUS score is ≥ 70**. At least **3 participants**. (spec/10-testing-quality.md, docs/03-requirements.md NFR06)

**Status:** the kit is ready. The sessions need real participants, so they're run by the team (Hussain owns this item) and the results go in [`results.md`](results.md).

## Participants
- 3 to 5 people who play padel or would book a sports court, and who haven't seen PadelHub before. Not team members.
- At least one participant on a phone (390 px class) and one on a laptop.
- Record age band, device and how often they book courts. Don't record names; use P1, P2, …

## Setup
- Deployed site or the local stack (`docker compose up -d` + `pnpm dev`) with freshly reseeded data: `docker compose exec -T api python -m app.cli seed --reset`.
- Each participant gets their own fresh demo player account, made through the normal sign-up form so the first-run path is tested too. Alternatively, use the seeded `noor@padelhub.bh` / `PadelHub2026` and reseed between participants.
- Test card: `4242 4242 4242 4242`, any future expiry, any CVC (simulated gateway).
- Facilitator script: read the task aloud, then don't help. Ask the participant to think aloud. Time each task from when it's read until the success state appears.

## Tasks

| # | Task (read aloud) | Success state | Target |
|---|---|---|---|
| T1 | "Find a free court in the Capital governorate for tonight and book it for yourself and one friend, Ali. Pay just your share by card." | Confirmation screen with the booking code | **≤ 2:00** |
| T2 | "Your plans changed. Cancel the booking you just made." | The booking shows as cancelled, with the refund shown | ≤ 1:00 |
| T3 | "The 8 pm slot at Saar Padel Club this Thursday is full. Ask to be told if it frees up." | "You're on the waitlist" state in My bookings | ≤ 1:00 |
| T4 | "Turn off email notifications." | The preference is saved on Me | ≤ 0:45 |

For each task, record: time, success (yes / with help / no), errors or wrong turns, and quotes.

## Afterwards
1. The participant fills in the SUS questionnaire ([`sus-form.md`](sus-form.md)) on their own.
2. Two open questions: "What was the most confusing moment?" and "What would make you use this instead of calling the club?"

## Scoring
- SUS: for odd items, score − 1; for even items, 5 − score. Sum the ten values and multiply by 2.5, giving 0–100 per participant. Report the mean and the range.
- NFR06 passes when the mean SUS is ≥ 70 and every participant finishes T1 in ≤ 2:00 (or the median is ≤ 2:00, with outliers explained).
- Each problem two or more participants hit becomes a fix (commit it, then log it in `docs/challenges.md`).
