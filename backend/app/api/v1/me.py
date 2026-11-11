"""/me endpoints (FR24): profile, password, preferences."""

from fastapi import APIRouter, Depends, Request, Response
from pydantic import Field, model_validator

from app.api.v1.auth import auth_out
from app.auth.deps import CurrentUser, logged_in, player
from app.core.net import client_ip
from app.models.auth import AuthOut, UserOut
from app.models.common import In, Name, Phone, Username
from app.models.play import UsualOut
from app.services import account, avatars, play, profile
from app.services.users import user_out

router = APIRouter(prefix="/me", tags=["me"])


class ProfileIn(In):
    name: Name | None = None
    username: Username | None = None
    phone: Phone | None = None


class PasswordIn(In):
    currentPassword: str = Field(min_length=1, max_length=128)
    newPassword: str = Field(min_length=1, max_length=128)


class AvatarIn(In):
    # a data URL; 100 KB of image is ~137 000 base64 characters
    image: str = Field(min_length=1, max_length=140_000)


class DeleteIn(In):
    password: str = Field(min_length=1, max_length=128)


class PrefsIn(In):
    emailNotifications: bool | None = None
    reduceMotion: bool | None = None
    # reduceMotion: null means "follow the OS setting", so an explicit null is a real value here
    clearReduceMotion: bool = False

    @model_validator(mode="after")
    def _one_way(self) -> "PrefsIn":
        if self.clearReduceMotion and self.reduceMotion is not None:
            raise ValueError("Send reduceMotion or clearReduceMotion, not both.")
        return self


@router.get("", response_model=UserOut)
async def me(user: CurrentUser = Depends(logged_in)) -> UserOut:
    return await user_out(user.doc)


@router.patch("", response_model=UserOut)
async def update_me(body: ProfileIn, request: Request, user: CurrentUser = Depends(logged_in)) -> UserOut:
    doc = await profile.update_profile(user, body.model_dump(exclude_none=True), client_ip(request))
    return await user_out(doc)


@router.patch("/password", response_model=AuthOut)
async def change_password(
    body: PasswordIn, request: Request, response: Response, user: CurrentUser = Depends(logged_in)
) -> AuthOut:
    """Signs out every other device; this one gets a fresh session (cookie) and access token."""
    issued = await profile.change_password(
        user,
        body.currentPassword,
        body.newPassword,
        user_agent=request.headers.get("user-agent"),
        ip=client_ip(request),
    )
    return await auth_out(issued, response)


@router.patch("/preferences", response_model=UserOut)
async def update_preferences(body: PrefsIn, user: CurrentUser = Depends(logged_in)) -> UserOut:
    prefs = body.model_dump(exclude_none=True, exclude={"clearReduceMotion"})
    if body.clearReduceMotion:
        prefs["reduceMotion"] = None
    return await user_out(await profile.update_prefs(user, prefs))


@router.delete("", status_code=204)
async def delete_me(body: DeleteIn, request: Request, response: Response, user: CurrentUser = Depends(player)) -> None:
    """BR-112: anonymise the account (blocked while booker of upcoming bookings) and end the session."""
    await account.delete_account(user, body.password, client_ip(request))
    response.delete_cookie("ph_rt", path="/api/v1/auth")


@router.get("/avatar", responses={200: {"content": {"image/webp": {}}}, 404: {}})
async def get_avatar(user: CurrentUser = Depends(logged_in)) -> Response:
    """The caller's own profile picture (P-27). The client adds ?v=<avatarUpdatedAt> so a cached copy is fine."""
    data, kind, _ = await avatars.get_avatar(user)
    return Response(content=data, media_type=kind, headers={"Cache-Control": "private, max-age=86400"})


@router.put("/avatar", response_model=UserOut)
async def put_avatar(body: AvatarIn, user: CurrentUser = Depends(logged_in)) -> UserOut:
    return await user_out(await avatars.set_avatar(user, body.image))


@router.delete("/avatar", response_model=UserOut)
async def delete_avatar(user: CurrentUser = Depends(logged_in)) -> UserOut:
    return await user_out(await avatars.remove_avatar(user))


@router.get("/usual", response_model=UsualOut | None)
async def my_usual(user: CurrentUser = Depends(player)) -> UsualOut | None:
    """Play tab "Your usual" (P-29): the most frequent completed game with the same crew, or null."""
    return await play.usual(user.id)
