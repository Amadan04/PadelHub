"""Email templates (plain text + simple HTML). Copy follows spec/05-api.md#message-formats."""

from html import escape

from app.core.config import get_settings


def _html(title: str, body: str, cta: tuple[str, str] | None = None) -> str:
    button = ""
    if cta:
        label, url = cta
        button = (
            f'<p style="margin:24px 0"><a href="{escape(url)}" style="background:#D7F23C;color:#0D1B2E;'
            f'padding:12px 20px;border-radius:4px;font-weight:700;text-decoration:none">'
            f"{escape(label)}</a></p>"
        )
    paragraphs = "".join(f"<p style='margin:0 0 12px'>{escape(p)}</p>" for p in body.split("\n\n"))
    return (
        '<div style="font-family:Manrope,Arial,sans-serif;color:#0D1B2E;max-width:520px;margin:auto;'
        'padding:24px">'
        '<div style="font-weight:800;letter-spacing:.02em;margin-bottom:16px">PADELHUB</div>'
        f"<h1 style='font-size:22px;margin:0 0 16px'>{escape(title)}</h1>{paragraphs}{button}"
        '<p style="color:#5B6778;font-size:12px;margin-top:24px">PadelHub · Bahrain</p></div>'
    )


def url(path: str) -> str:
    return get_settings().app_base_url.rstrip("/") + path


def verify_email(name: str, token: str) -> tuple[str, str, str]:
    link = url(f"/verify-email?token={token}")
    text = (
        f"Hi {name},\n\nConfirm your email to start booking courts:\n{link}\n\nThe link works for 24 hours."
    )
    return (
        "Verify your email",
        text,
        _html(
            "Verify your email",
            f"Hi {name},\n\nConfirm your email to start booking courts. The link works for 24 hours.",
            ("Verify email", link),
        ),
    )


def reset_password(name: str, token: str) -> tuple[str, str, str]:
    link = url(f"/reset-password?token={token}")
    text = (
        f"Hi {name},\n\nReset your PadelHub password here:\n{link}\n\n"
        "The link works once and expires in 30 minutes. If you didn't ask for this, ignore this email."
    )
    body = (
        f"Hi {name},\n\nUse the button below to choose a new password. It works once and expires in "
        "30 minutes.\n\nIf you didn't ask for this, you can ignore this email."
    )
    return "Reset your password", text, _html("Reset your password", body, ("Choose a new password", link))


def notification(title: str, body: str, path: str | None) -> tuple[str, str, str]:
    link = url(path) if path else url("/alerts")
    text = f"{body}\n\n{link}"
    return title, text, _html(title, body, ("Open PadelHub", link))
