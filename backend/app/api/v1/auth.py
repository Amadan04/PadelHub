"""/auth endpoints (spec/05-api.md#auth-uc1-fr01fr03)."""

from fastapi import APIRouter, Depends, Request, Response

from app.auth.deps import CurrentUser, client_ip, logged_in, public
from app.core.config import get_settings
from app.core.errors import AppError
from app.core.ratelimit import AUTH_LIMIT, limiter
from app.models.auth import AuthOut, ForgotIn, LoginIn, RegisterIn, ResetIn, TokenIn, UserOut
from app.services import auth as svc
from app.services.users import user_out

router = APIRouter(prefix="/auth", tags=["auth"])

COOKIE = "ph_rt"
COOKIE_PATH = "/api/v1/auth"


def set_refresh_cookie(response: Response, raw: str) -> None:
    s = get_settings()
    response.set_cookie(
        COOKIE,
        raw,
        max_age=s.refresh_token_days * 24 * 3600,
        httponly=True,
        secure=s.env in ("production", "preview"),
        samesite="lax",
        path=COOKIE_PATH,
    )


def _clear_cookie(response: Response) -> None:
    response.delete_cookie(COOKIE, path=COOKIE_PATH)


def _check_csrf(request: Request) -> None:
    """Cookie-authenticated endpoints need the custom header and, when sent, a trusted Origin."""
    if request.headers.get("x-requested-with") != "fetch":
        raise AppError("FORBIDDEN", "Missing request header.", 403)
    origin = request.headers.get("origin")
    if origin:
        s = get_settings()
        allowed = {s.app_base_url.rstrip("/"), *(o.rstrip("/") for o in s.cors_origins)}
        if origin.rstrip("/") not in allowed:
            raise AppError("FORBIDDEN", "Untrusted origin.", 403)


async def auth_out(issued: svc.Issued, response: Response) -> AuthOut:
    set_refresh_cookie(response, issued.refresh_token)
    return AuthOut(user=await user_out(issued.user), accessToken=issued.access_token)


@router.post("/register", status_code=201, response_model=AuthOut)
@limiter.limit(AUTH_LIMIT)
async def register(body: RegisterIn, request: Request, response: Response, _: object = Depends(public)) -> AuthOut:
    issued = await svc.register(body, user_agent=request.headers.get("user-agent"), ip=client_ip(request))
    return await auth_out(issued, response)


@router.post("/login", response_model=AuthOut)
@limiter.limit(AUTH_LIMIT)
async def login(body: LoginIn, request: Request, response: Response, _: object = Depends(public)) -> AuthOut:
    issued = await svc.login(
        body.identifier, body.password, user_agent=request.headers.get("user-agent"), ip=client_ip(request)
    )
    return await auth_out(issued, response)


@router.post(
    "/refresh",
    response_model=AuthOut,
    responses={204: {"description": "No refresh cookie was sent: a guest, nothing to refresh"}},
)
async def refresh(request: Request, response: Response, _: object = Depends(public)) -> AuthOut | Response:
    _check_csrf(request)
    if not request.cookies.get(COOKIE):
        # a logged-out visitor's start-up check: answer "no session" without an error status (no 401 logged
        # in the browser console on every public page). A cookie that is present but invalid is still a 401.
        return Response(status_code=204)
    try:
        issued = await svc.refresh(
            request.cookies.get(COOKIE), user_agent=request.headers.get("user-agent"), ip=client_ip(request)
        )
    except AppError:
        _clear_cookie(response)
        raise
    return await auth_out(issued, response)


@router.post("/logout", status_code=204)
async def logout(request: Request, response: Response, _: object = Depends(public)) -> Response:
    _check_csrf(request)
    await svc.logout(request.cookies.get(COOKIE))
    response.status_code = 204
    _clear_cookie(response)
    return response


@router.post("/verify-email", response_model=UserOut)
async def verify_email(body: TokenIn, _: object = Depends(public)) -> UserOut:
    return await user_out(await svc.verify_email(body.token))


@router.post("/verify-email/resend", status_code=204)
@limiter.limit(AUTH_LIMIT)
async def resend_verification(request: Request, user: CurrentUser = Depends(logged_in)) -> Response:
    if not user.email_verified:
        await svc.send_verification(user.doc)
    return Response(status_code=204)


@router.post("/forgot-password", status_code=204)
@limiter.limit(AUTH_LIMIT)
async def forgot_password(body: ForgotIn, request: Request, _: object = Depends(public)) -> Response:
    await svc.forgot_password(str(body.email))
    return Response(status_code=204)


@router.post("/reset-password", status_code=204)
@limiter.limit(AUTH_LIMIT)
async def reset_password(body: ResetIn, request: Request, _: object = Depends(public)) -> Response:
    await svc.reset_password(body.token, body.password, ip=client_ip(request))
    return Response(status_code=204)
