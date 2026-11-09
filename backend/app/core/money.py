"""Money: integer fils in code, Decimal128 (3 dp) in MongoDB, "12.000" strings in JSON (spec T9)."""

from decimal import ROUND_HALF_UP, Decimal, InvalidOperation

from bson.decimal128 import Decimal128

FILS_PER_BHD = 1000
_Q = Decimal("0.001")


def fils_from_decimal(value: Decimal | Decimal128 | str | int) -> int:
    if isinstance(value, Decimal128):
        value = value.to_decimal()
    try:
        d = Decimal(str(value))
    except InvalidOperation as exc:
        raise ValueError(f"invalid money amount {value!r}") from exc
    if d != d.quantize(_Q):
        raise ValueError(f"money must have at most 3 decimals: {value!r}")
    return int((d * FILS_PER_BHD).to_integral_value(rounding=ROUND_HALF_UP))


def to_decimal(fils: int) -> Decimal:
    return (Decimal(fils) / FILS_PER_BHD).quantize(_Q)


def to_d128(fils: int) -> Decimal128:
    return Decimal128(to_decimal(fils))


def to_str(fils: int) -> str:
    """12000 -> '12.000' (JSON representation)."""
    return f"{to_decimal(fils):.3f}"


def fmt_bhd(fils: int) -> str:
    """12000 -> 'BHD 12.000' (emails, share text)."""
    return f"BHD {to_str(fils)}"
