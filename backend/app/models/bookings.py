from typing import Literal

from pydantic import EmailStr, Field, model_validator

from app.models.common import In, ObjectIdStr, Out

PayMode = Literal["full_card", "share_card", "at_club"]


class InviteeIn(In):
    userId: ObjectIdStr | None = None
    email: EmailStr | None = None

    @model_validator(mode="after")
    def _one(self) -> "InviteeIn":
        if (self.userId is None) == (self.email is None):
            raise ValueError("Give either a userId or an email.")
        return self


class BookingIn(In):
    courtId: ObjectIdStr
    slotStart: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|\+00:00)$")
    payMode: PayMode
    cardToken: str | None = Field(default=None, max_length=600)
    invitees: list[InviteeIn] = Field(default_factory=list, max_length=3)

    @model_validator(mode="after")
    def _card(self) -> "BookingIn":
        if self.payMode in ("full_card", "share_card") and not self.cardToken:
            raise ValueError("A card is needed to pay now.")
        if self.payMode == "at_club" and self.cardToken:
            raise ValueError("No card is needed when paying at the club.")
        return self


class CancelIn(In):
    reason: str | None = Field(default=None, max_length=300)


class PayIn(In):
    playerIndex: int | Literal["all"]
    cardToken: str = Field(max_length=600)


class CashIn(In):
    paid: bool


class AddInviteeIn(InviteeIn):
    pass


class AcceptIn(In):
    payNow: bool = False
    cardToken: str | None = Field(default=None, max_length=600)


class ClubRef(Out):
    id: str
    slug: str
    name: str
    area: str
    address: str


class CourtRef(Out):
    id: str
    number: int
    name: str
    type: str


class PlayerOut(Out):
    index: int
    userId: str | None
    name: str
    initials: str
    role: str
    inviteStatus: str
    share: str
    shareFils: int
    paidFils: int
    owesFils: int
    paid: bool
    paidMethod: str | None
    coveredByBooker: bool
    isMe: bool
    refundedFils: int = 0
    phone: str | None = None


class BookingOut(Out):
    id: str
    code: str
    club: ClubRef
    court: CourtRef
    slotStart: str
    slotEnd: str
    businessDate: str
    whenLabel: str
    timeLabel: str
    status: str
    checkedIn: bool
    price: str
    priceFils: int
    payMode: str
    source: str
    walkIn: dict[str, str | None] | None
    players: list[PlayerOut]
    myRole: str
    myIndex: int | None
    myShareFils: int
    myOwesFils: int
    owedTotalFils: int
    canCancel: bool
    isLate: bool
    refundPreviewFils: int
    cancellationDeadlineHours: int
    lateCancellation: bool | None
    cancelledByRole: str | None
    createdAt: str
    reviewable: bool = False
    reviewed: bool = False
    myRating: int | None = None


class BookingPage(Out):
    items: list[BookingOut]
    nextCursor: str | None


class PublicBookingOut(Out):
    code: str
    clubName: str
    clubSlug: str
    courtNumber: int
    whenLabel: str
    timeLabel: str
    status: str
    bookingId: str | None


class ShareOut(Out):
    text: str
    url: str
    waUrl: str
