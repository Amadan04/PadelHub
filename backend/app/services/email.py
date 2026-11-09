"""Email sending (Gmail SMTP in production, Mailpit locally, an in-memory outbox in tests).

Emails are sent after the transaction commits and never fail the request (BR-71): failures are logged and
the notification's emailStatus is set to "failed".
"""

import asyncio
import logging
import smtplib
import ssl
from dataclasses import dataclass
from email.message import EmailMessage
from email.utils import make_msgid

from app.core.config import get_settings

log = logging.getLogger("padelhub.email")


@dataclass
class Sent:
    to: str
    subject: str
    text: str
    html: str | None


outbox: list[Sent] = []


def _send_smtp(msg: EmailMessage) -> None:
    s = get_settings()
    with smtplib.SMTP(s.smtp_host, s.smtp_port, timeout=15) as smtp:
        if s.smtp_starttls:
            smtp.starttls(context=ssl.create_default_context())
        if s.smtp_user:
            smtp.login(s.smtp_user, s.smtp_password)
        smtp.send_message(msg)


async def send_email(to: str, subject: str, text: str, html: str | None = None) -> bool:
    """Send one email. Returns True on success, False (logged) on failure."""
    s = get_settings()
    if s.email_backend == "memory":
        outbox.append(Sent(to, subject, text, html))
        return True
    msg = EmailMessage()
    msg["From"] = s.mail_from
    msg["To"] = to
    msg["Subject"] = subject
    msg["Message-ID"] = make_msgid(domain="padelhub")
    msg.set_content(text)
    if html:
        msg.add_alternative(html, subtype="html")
    try:
        await asyncio.to_thread(_send_smtp, msg)
    except (OSError, smtplib.SMTPException) as exc:
        log.warning("email send failed", extra={"extra_fields": {"subject": subject, "error": str(exc)}})
        return False
    return True
