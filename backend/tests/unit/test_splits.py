from hypothesis import given
from hypothesis import strategies as st

from app.services.splits import SplitPlayer, equal_split, leftover, owes, recalc


def test_equal_split_leftover_to_booker() -> None:
    assert equal_split(14000, 3) == [4668, 4666, 4666]
    assert equal_split(14000, 4) == [3500, 3500, 3500, 3500]
    assert equal_split(9500, 4) == [2375, 2375, 2375, 2375]
    assert equal_split(10500, 1) == [10500]
    assert leftover(14000, 3) == 2


@given(st.integers(min_value=1, max_value=99_999_999), st.integers(min_value=1, max_value=4))
def test_equal_split_always_sums_exactly(total: int, n: int) -> None:
    shares = equal_split(total, n)
    assert sum(shares) == total
    assert max(shares) - min(shares) < n


def test_decline_after_booker_paid_share_moves_remaining_to_owing_players() -> None:
    # 14.000 for 4, booker paid 3.500 by card, invitee 1 declines
    players = [
        SplitPlayer(paid=3500, share=3500, active=True),
        SplitPlayer(paid=0, share=3500, active=False),
        SplitPlayer(paid=0, share=3500, active=True),
        SplitPlayer(paid=0, share=3500, active=True),
    ]
    assert recalc(14000, players) == [3500, 0, 5250, 5250]


def test_booker_covers_when_nobody_else_owes() -> None:
    players = [
        SplitPlayer(paid=4668, share=4668, active=True),
        SplitPlayer(paid=4666, share=4666, active=True),
        SplitPlayer(paid=0, share=4666, active=False),
    ]
    assert recalc(14000, players) == [9334, 4666, 0]


def test_pay_at_club_recalc_is_equal_split_again() -> None:
    players = [SplitPlayer(0, 3500, True), SplitPlayer(0, 3500, True), SplitPlayer(0, 3500, False)]
    assert recalc(14000, players) == [7000, 7000, 0]


def test_adding_a_player_splits_the_unpaid_part() -> None:
    players = [SplitPlayer(7000, 7000, True), SplitPlayer(0, 7000, True), SplitPlayer(0, 0, True)]
    assert recalc(14000, players) == [7000, 3500, 3500]


def test_full_card_mode_keeps_equal_informational_shares() -> None:
    players = [
        SplitPlayer(14000, 4668, True),
        SplitPlayer(0, 4666, True, True),
        SplitPlayer(0, 4666, False, True),
    ]
    assert recalc(14000, players) == [7000, 7000, 0]


def test_owes() -> None:
    assert owes(3500, 0, False) == 3500
    assert owes(3500, 3500, False) == 0
    assert owes(3500, 0, True) == 0


@given(
    st.integers(min_value=1000, max_value=60000),
    st.lists(st.tuples(st.booleans(), st.integers(min_value=0, max_value=1)), min_size=1, max_size=3),
)
def test_recalc_always_sums_to_price(total: int, invitees: list[tuple[bool, int]]) -> None:
    n = 1 + len(invitees)
    base = equal_split(total, n)
    players = [SplitPlayer(paid=base[0], share=base[0], active=True)]
    for k, (active, paid_flag) in enumerate(invitees, start=1):
        paid = base[k] if (paid_flag and active) else 0
        players.append(SplitPlayer(paid=paid, share=base[k], active=active))
    shares = recalc(total, players)
    assert sum(shares) == total
    for p, s in zip(players, shares, strict=True):
        if p.active:
            assert s >= p.paid
        else:
            assert s == 0
