# Usability test: results (NFR06)

**Not run yet.** The sessions need 3+ outside participants (see [`protocol.md`](protocol.md) and spec/13-open-questions.md). Fill in this table after each session.

| Participant | Device | T1 time (≤ 2:00) | T1 | T2 | T3 | T4 | SUS |
|---|---|---|---|---|---|---|---|
| P1 | | | | | | | |
| P2 | | | | | | | |
| P3 | | | | | | | |
| **Mean** | | | | | | | |

## Problems seen (2+ participants → fix)

| Problem | Participants | Fix (commit) |
|---|---|---|
| | | |

## Proxy evidence until the sessions run
- The AC3 Playwright test does T1's flow (search → club → slot → invite → pay → confirmation) with no waits beyond the UI's own. It finishes in well under 2 minutes, so the flow has no built-in delay that would stop a person meeting the target.
- Keyboard-only completion of search → book → cancel (AC12).
