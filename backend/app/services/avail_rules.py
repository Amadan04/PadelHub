"""Pure availability rules: Hot (BR-23, D6), time matching (BR-21, D4a) and nearest times (BR-22)."""

from collections.abc import Sequence
from datetime import datetime

MATCH_WINDOW_MIN = 45
HOT_WAITLIST = 2


def is_hot(free_courts: int, total_courts: int, waiting: int) -> bool:
    """Only one court left (club has 2+ courts), or 2+ people waiting at that club and time."""
    if free_courts == 0:
        return False
    return (total_courts >= 2 and free_courts == 1) or waiting >= HOT_WAITLIST


def match_slot(start_mins: Sequence[int], wanted_min: int) -> int | None:
    """Index of the slot starting closest to the wanted time within ±45 min (ties go to the later slot)."""
    best: int | None = None
    best_d = MATCH_WINDOW_MIN + 1
    for i, m in enumerate(start_mins):
        d = abs(m - wanted_min)
        if d > MATCH_WINDOW_MIN:
            continue
        if best is None or d < best_d or (d == best_d and m > start_mins[best]):
            best, best_d = i, d
    return best


def nearest_free(
    starts: Sequence[datetime], free: Sequence[bool], target: datetime, limit: int = 3
) -> list[int]:
    """Indexes of free slots ordered by distance to target (ties go to the later slot), excluding target."""
    candidates = [
        (abs((s - target).total_seconds()), -s.timestamp(), i)
        for i, (s, ok) in enumerate(zip(starts, free, strict=True))
        if ok and s != target
    ]
    candidates.sort()
    return [i for _, _, i in candidates[:limit]]
