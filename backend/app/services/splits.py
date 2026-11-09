"""Cost splitting in fils (BR-40, BR-43). Pure functions; shares always add up exactly to the price."""

from dataclasses import dataclass


def equal_split(total_fils: int, n: int) -> list[int]:
    """BR-40: share = floor(P / n); the leftover fils go to the booker (index 0)."""
    if n < 1:
        raise ValueError("at least one player")
    share = total_fils // n
    shares = [share] * n
    shares[0] += total_fils - share * n
    return shares


def leftover(total_fils: int, n: int) -> int:
    return total_fils - (total_fils // n) * n


@dataclass
class SplitPlayer:
    paid: int  # fils already paid by this player (card + cash, net of refunds/reversals)
    share: int  # current share
    active: bool  # booker, accepted or pending (not declined/expired)
    covered: bool = False  # covered by the booker (full_card mode)


def recalc(total_fils: int, players: list[SplitPlayer]) -> list[int]:
    """BR-43 roster change. Index 0 is the booker. Returns the new share for every player (inactive → 0).

    R = P − Σ paid by remaining players; R is split equally among remaining players who still owe,
    leftover fils to the booker; if nobody else owes, the booker's share absorbs R ("booker covers it", D1a).
    """
    if not players or not players[0].active:
        raise ValueError("the booker must be active")
    if any(p.covered for p in players):  # full_card: the booker paid everything; shares stay informational
        n = sum(1 for p in players if p.active)
        eq = equal_split(total_fils, n)
        out, k = [], 0
        for p in players:
            if p.active:
                out.append(eq[k])
                k += 1
            else:
                out.append(0)
        return out

    active = [i for i, p in enumerate(players) if p.active]
    paid_total = sum(players[i].paid for i in active)
    remaining = total_fils - paid_total
    shares = [players[i].paid if i in active else 0 for i in range(len(players))]
    if remaining <= 0:
        return shares
    # still owing: paid less than their share, or nothing paid yet (new invitees start with share 0)
    owing = [i for i in active if players[i].paid < players[i].share or players[i].paid == 0]
    if not owing:
        shares[0] += remaining
        return shares
    part = remaining // len(owing)
    for i in owing:
        shares[i] += part
    shares[0] += remaining - part * len(owing)
    return shares


def owes(share: int, paid: int, covered: bool) -> int:
    return 0 if covered else max(0, share - paid)
