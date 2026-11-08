"""/me endpoints (FR24)."""

from fastapi import APIRouter, Depends

from app.auth.deps import CurrentUser, logged_in
from app.models.auth import UserOut
from app.services.users import user_out

router = APIRouter(prefix="/me", tags=["me"])


@router.get("", response_model=UserOut)
async def me(user: CurrentUser = Depends(logged_in)) -> UserOut:
    return await user_out(user.doc)
