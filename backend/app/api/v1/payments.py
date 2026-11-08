"""Card tokenization for the simulated gateway (D1). The request body is never logged."""

from fastapi import APIRouter, Depends, Request
from pydantic import Field

from app.auth.deps import CurrentUser, player
from app.core.ratelimit import CARD_LIMIT, limiter
from app.models.common import In, Out
from app.payments import gateway

router = APIRouter(prefix="/payments", tags=["payments"])


class CardIn(In):
    number: str = Field(min_length=12, max_length=23)
    expMonth: int = Field(ge=1, le=12)
    expYear: int = Field(ge=0, le=9999)
    cvc: str = Field(min_length=3, max_length=4)
    name: str = Field(min_length=1, max_length=80)


class CardTokenOut(Out):
    token: str
    brand: str
    last4: str
    expiresAt: str


@router.post("/tokens", response_model=CardTokenOut)
@limiter.limit(CARD_LIMIT)
async def create_token(body: CardIn, request: Request, user: CurrentUser = Depends(player)) -> CardTokenOut:
    tok = gateway.tokenize(
        number=body.number,
        exp_month=body.expMonth,
        exp_year=body.expYear,
        cvc=body.cvc,
        name=body.name,
        owner=user.id,
    )
    return CardTokenOut(token=tok.token, brand=tok.brand, last4=tok.last4, expiresAt=tok.expires_at)
