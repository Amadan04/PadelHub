from decimal import Decimal

import pytest

from app.core.money import fils_from_decimal, fmt_bhd, to_d128, to_str


def test_money_helpers() -> None:
    assert fils_from_decimal(Decimal("12.5")) == 12500
    assert fils_from_decimal(to_d128(4668)) == 4668
    assert to_str(14000) == "14.000"
    assert fmt_bhd(2375) == "BHD 2.375"
    with pytest.raises(ValueError, match="at most 3 decimals"):
        fils_from_decimal("1.0001")
