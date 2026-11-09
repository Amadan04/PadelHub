"""Email per event (spec/05 message formats): subject, body, and one button to the right screen."""

import pytest

from app.services import templates


@pytest.mark.parametrize(
    ("type_", "title", "data", "subject", "cta"),
    [
        (
            "booking_confirmed",
            "Booking confirmed",
            {"code": "PH-3XR8"},
            "Booking confirmed · PH-3XR8",
            "View your booking",
        ),
        ("invite_received", "Ali invited you to play", {}, "Ali invited you to play", "Answer the invite"),
        (
            "slot_freed",
            "A court just freed up!",
            {"clubName": "Seef Glass Courts"},
            "A court just freed up at Seef Glass Courts",
            "Book it now",
        ),
        ("booking_cancelled", "Your booking was cancelled", {}, "Your booking was cancelled", "Find another court"),
        ("payment_reminder", "BHD 2.625 still owed for tonight", {}, "BHD 2.625 still owed for tonight", "Pay now"),
        ("club_approved", "x", {}, "Your club is live", "Open your club"),
        ("club_rejected", "x", {}, "Your club needs changes", "Fix and resubmit"),
        ("unknown_event", "Hello", {}, "Hello", "Open PadelHub"),
    ],
)
def test_subjects_and_buttons(type_: str, title: str, data: dict[str, object], subject: str, cta: str) -> None:
    s, text, html = templates.event(type_, title, "Body line", {**data, "path": "/bookings"})
    assert s == subject
    assert text == f"Body line\n\n{cta}: http://localhost:5173/bookings"
    assert f">{cta}</a>" in html


def test_missing_fields_never_break_the_subject() -> None:
    s, _, _ = templates.event("booking_confirmed", "Booking confirmed", "b", {})
    assert s == "Booking confirmed"


def test_html_escapes_user_text() -> None:
    _, _, html = templates.event("review_prompt", "How was <b>X</b>?", "<script>x</script>", {})
    assert "<script>" not in html
    assert "&lt;b&gt;X&lt;/b&gt;" in html
