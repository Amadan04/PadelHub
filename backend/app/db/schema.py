"""MongoDB $jsonSchema validators and indexes for PadelHub (spec/04-data-model.md).

Used by the API at startup (apply_schema) and by padelhub_db/setup_db.py.
"""

from typing import Any

from pymongo import ASCENDING, DESCENDING, IndexModel

OID = {"bsonType": "objectId"}
OID_OR_NULL = {"bsonType": ["objectId", "null"]}
DATE = {"bsonType": "date"}
DATE_OR_NULL = {"bsonType": ["date", "null"]}
DEC = {"bsonType": "decimal"}
INT = {"bsonType": ["int", "long"]}
BOOL = {"bsonType": "bool"}
HHMM = {"bsonType": "string", "pattern": r"^([01]\d|2[0-3]):[0-5]\d$"}
YMD = {"bsonType": "string", "pattern": r"^\d{4}-\d{2}-\d{2}$"}
PHONE = {"bsonType": "string", "pattern": r"^\+973\d{8}$"}
GOVS = ["Capital", "Muharraq", "Northern", "Southern"]


def s(max_len: int, min_len: int = 0) -> dict[str, Any]:
    return {"bsonType": "string", "minLength": min_len, "maxLength": max_len}


def s_or_null(max_len: int) -> dict[str, Any]:
    return {"bsonType": ["string", "null"], "maxLength": max_len}


def obj(required: list[str], props: dict[str, Any], strict: bool = True) -> dict[str, Any]:
    out: dict[str, Any] = {"bsonType": "object", "properties": props}
    if required:  # MongoDB rejects an empty `required` array
        out["required"] = required
    if strict:
        out["additionalProperties"] = False
    return out


def arr(items: dict[str, Any], max_items: int, min_items: int = 0) -> dict[str, Any]:
    return {"bsonType": "array", "items": items, "maxItems": max_items, "minItems": min_items}


def doc(required: list[str], props: dict[str, Any]) -> dict[str, Any]:
    return {"$jsonSchema": obj(required, {"_id": {}, **props})}


PRICE_BAND = obj(
    ["days", "from", "price"],
    {"days": arr({"bsonType": "int", "minimum": 0, "maximum": 6}, 7, 1), "from": HHMM, "price": DEC},
)
DAY_SCHEDULE = obj(
    ["day", "closed"],
    {
        "day": {"bsonType": "int", "minimum": 0, "maximum": 6},
        "closed": BOOL,
        "open": HHMM,
        "close": HHMM,
        "firstSlot": HHMM,
    },
)
SPECIAL_SCHEDULE = obj(
    ["_id", "label", "fromDate", "toDate", "closed"],
    {
        "_id": OID,
        "label": s(60, 1),
        "fromDate": YMD,
        "toDate": YMD,
        "closed": BOOL,
        "open": HHMM,
        "close": HHMM,
        "firstSlot": HHMM,
        "priceBands": {"bsonType": ["array", "null"], "items": PRICE_BAND, "maxItems": 30},
    },
)
BLOCK = obj(
    ["_id", "from", "to", "reason"],
    {"_id": OID, "from": DATE, "to": DATE, "reason": s(200, 1), "createdBy": OID_OR_NULL},
)
PLAYER = obj(
    ["name", "role", "inviteStatus", "shareFils", "paidFils", "coveredByBooker"],
    {
        "userId": OID_OR_NULL,
        "email": s_or_null(254),
        "name": s(80, 1),
        "role": {"enum": ["booker", "invitee"]},
        "inviteStatus": {"enum": ["accepted", "pending", "declined", "expired"]},
        "shareFils": {"bsonType": ["int", "long"], "minimum": 0},
        "paidFils": {"bsonType": ["int", "long"], "minimum": 0},
        "cashFils": {"bsonType": ["int", "long"], "minimum": 0},
        "coveredByBooker": BOOL,
        "invitationId": OID_OR_NULL,
        "respondedAt": DATE_OR_NULL,
    },
)

VALIDATORS: dict[str, dict[str, Any]] = {
    "users": doc(
        [
            "name",
            "username",
            "email",
            "emailVerified",
            "phone",
            "passwordHash",
            "role",
            "status",
            "failedLogins",
            "tokenVersion",
            "prefs",
            "createdAt",
        ],
        {
            "name": s(60, 2),
            "username": {"bsonType": "string", "pattern": r"^[a-z0-9_.]{3,40}$"},
            "email": s(254, 3),
            "emailVerified": BOOL,
            "phone": {"bsonType": "string", "maxLength": 40},
            "passwordHash": s(200),
            "role": {"enum": ["player", "club_manager", "admin"]},
            "clubId": OID_OR_NULL,
            "status": {"enum": ["active", "deactivated", "deleted"]},
            "failedLogins": INT,
            "lockUntil": DATE_OR_NULL,
            "tokenVersion": INT,
            "prefs": obj(
                ["emailNotifications"],
                {"emailNotifications": BOOL, "reduceMotion": {"bsonType": ["bool", "null"]}},
            ),
            "createdAt": DATE,
            "updatedAt": DATE_OR_NULL,
            "deletedAt": DATE_OR_NULL,
            "avatarUpdatedAt": DATE_OR_NULL,
        },
    ),
    # P-27: one small profile picture per user, _id = the user's id; the API caps it at 100 KB
    "avatars": doc(
        ["image", "contentType", "size", "updatedAt"],
        {
            "image": {"bsonType": "binData"},
            "contentType": {"enum": ["image/webp", "image/jpeg", "image/png"]},
            "size": {"bsonType": "int", "minimum": 1, "maximum": 102400},
            "updatedAt": DATE,
        },
    ),
    "sessions": doc(
        ["userId", "refreshTokenHash", "family", "createdAt", "expiresAt"],
        {
            "userId": OID,
            "refreshTokenHash": s(128, 32),
            "family": s(64, 8),
            "createdAt": DATE,
            "expiresAt": DATE,
            "revokedAt": DATE_OR_NULL,
            "replacedBy": s_or_null(128),
            "userAgent": s_or_null(300),
            "ip": s_or_null(64),
        },
    ),
    "tokens": doc(
        ["type", "tokenHash", "expiresAt", "createdAt"],
        {
            "type": {"enum": ["verify_email", "reset_password", "invite"]},
            "tokenHash": s(128, 32),
            "userId": OID_OR_NULL,
            "email": s_or_null(254),
            "bookingId": OID_OR_NULL,
            "playerIndex": {"bsonType": ["int", "null"]},
            "expiresAt": DATE,
            "usedAt": DATE_OR_NULL,
            "createdAt": DATE,
        },
    ),
    "clubs": doc(
        [
            "name",
            "slug",
            "governorate",
            "area",
            "address",
            "contact",
            "crNumber",
            "amenities",
            "photos",
            "weeklySchedule",
            "specialSchedules",
            "priceBands",
            "cancellationDeadlineHours",
            "bookingHorizonDays",
            "status",
            "ratingSum",
            "ratingCount",
            "managerIds",
            "version",
            "createdAt",
        ],
        {
            "name": s(80, 2),
            "slug": {"bsonType": "string", "pattern": r"^[a-z0-9-]{2,80}$"},
            "governorate": {"enum": GOVS},
            "area": s(60, 1),
            "address": s(200, 1),
            "location": {"bsonType": ["object", "null"]},
            "contact": obj([], {"phone": {"bsonType": ["string", "null"]}, "email": s_or_null(254)}),
            "crNumber": s(40, 1),
            "amenities": arr(s(40, 1), 12),
            "photos": arr(obj(["url", "alt"], {"url": s(500, 8), "alt": s(140)}), 8),
            "weeklySchedule": arr(DAY_SCHEDULE, 7),
            "specialSchedules": arr(SPECIAL_SCHEDULE, 20),
            "priceBands": arr(PRICE_BAND, 30),
            "cancellationDeadlineHours": {"bsonType": "int", "minimum": 0, "maximum": 48},
            "bookingHorizonDays": {"bsonType": "int", "minimum": 1, "maximum": 60},
            "status": {"enum": ["pending", "approved", "rejected", "suspended"]},
            "rejection": {
                "bsonType": ["object", "null"],
                "properties": {
                    "reasonCode": {"bsonType": "string"},
                    "note": {"bsonType": ["string", "null"]},
                },
            },
            "suspension": {"bsonType": ["object", "null"]},
            "ratingSum": INT,
            "ratingCount": INT,
            "managerIds": arr(OID, 10),
            "version": INT,
            "createdAt": DATE,
            "updatedAt": DATE_OR_NULL,
            "approvedAt": DATE_OR_NULL,
        },
    ),
    "courts": doc(
        ["clubId", "name", "number", "type", "surface", "blocks", "isActive", "version", "createdAt"],
        {
            "clubId": OID,
            "name": s(40, 1),
            "number": {"bsonType": "int", "minimum": 1, "maximum": 40},
            "type": {"enum": ["indoor", "outdoor"]},
            "surface": s(60, 1),
            "priceBands": {"bsonType": ["array", "null"], "items": PRICE_BAND, "maxItems": 30},
            "blocks": arr(BLOCK, 50),
            "isActive": BOOL,
            "version": INT,
            "fence": {"bsonType": ["int", "long"]},  # bumped by bookings and settings changes (P-38)
            "createdAt": DATE,
            "updatedAt": DATE_OR_NULL,
        },
    ),
    "bookings": doc(
        [
            "code",
            "clubId",
            "courtId",
            "slotStart",
            "slotEnd",
            "businessDate",
            "status",
            "price",
            "payMode",
            "players",
            "source",
            "createdAt",
        ],
        {
            "code": {"bsonType": "string", "pattern": r"^PH-[A-Z2-9]{4}$"},
            "clubId": OID,
            "courtId": OID,
            "slotStart": DATE,
            "slotEnd": DATE,
            "businessDate": YMD,
            "status": {"enum": ["confirmed", "cancelled", "completed", "no_show"]},
            "checkedInAt": DATE_OR_NULL,
            "price": DEC,
            "payMode": {"enum": ["full_card", "share_card", "at_club"]},
            "bookerId": OID_OR_NULL,
            "players": arr(PLAYER, 4, 1),
            "walkIn": {
                "bsonType": ["object", "null"],
                "properties": {"name": s(80, 1), "phone": {"bsonType": ["string", "null"]}},
            },
            "source": {"enum": ["app", "walk_in", "phone"]},
            "cancelledAt": DATE_OR_NULL,
            "cancelledBy": OID_OR_NULL,
            "cancelledByRole": {"enum": ["player", "club_manager", "admin", "system", None]},
            "lateCancellation": {"bsonType": ["bool", "null"]},
            "cancelReason": s_or_null(300),
            "reminderSentAt": DATE_OR_NULL,
            "reviewPromptSentAt": DATE_OR_NULL,
            "statusChangedAt": DATE_OR_NULL,
            "createdAt": DATE,
            "updatedAt": DATE_OR_NULL,
        },
    ),
    "payments": doc(
        ["bookingId", "clubId", "type", "amount", "method", "createdAt"],
        {
            "bookingId": OID,
            "clubId": OID,
            "payerId": OID_OR_NULL,
            "playerIndex": {"bsonType": ["int", "null"]},
            "type": {"enum": ["charge", "refund", "cash", "cash_reversal"]},
            "amount": DEC,
            "method": {"enum": ["card", "cash"]},
            "card": {
                "bsonType": ["object", "null"],
                "properties": {
                    "brand": {"bsonType": "string"},
                    "last4": {"bsonType": "string", "pattern": r"^\d{4}$"},
                },
            },
            "gatewayRef": s_or_null(64),
            "refundOf": OID_OR_NULL,
            "allocations": {"bsonType": ["array", "null"]},
            "createdBy": OID_OR_NULL,
            "createdAt": DATE,
        },
    ),
    "waitlist_entries": doc(
        ["clubId", "slotStart", "businessDate", "userId", "createdAt"],
        {
            "clubId": OID,
            "courtId": OID_OR_NULL,
            "slotStart": DATE,
            "businessDate": YMD,
            "userId": OID,
            "createdAt": DATE,
            "notifiedAt": DATE_OR_NULL,
        },
    ),
    "notifications": doc(
        ["userId", "type", "title", "body", "data", "read", "createdAt"],
        {
            "userId": OID,
            "type": s(40, 1),
            "title": s(140, 1),
            "body": s(600),
            "data": {"bsonType": "object"},
            "actionState": {"enum": ["pending", "accepted", "declined", "done", None]},
            "read": BOOL,
            "emailStatus": {"enum": ["sent", "skipped", "failed", "pending", None]},
            "createdAt": DATE,
        },
    ),
    "reviews": doc(
        [
            "clubId",
            "bookingId",
            "userId",
            "rating",
            "comment",
            "reports",
            "reportCount",
            "status",
            "createdAt",
        ],
        {
            "clubId": OID,
            "bookingId": OID,
            "userId": OID,
            "rating": {"bsonType": "int", "minimum": 1, "maximum": 5},
            "comment": s(500),
            "reports": arr(
                obj(
                    ["userId", "reason", "at"],
                    {"userId": OID, "reason": s(40), "note": s_or_null(300), "at": DATE},
                ),
                50,
            ),
            "reportCount": INT,
            "status": {"enum": ["visible", "removed"]},
            "removedBy": OID_OR_NULL,
            "createdAt": DATE,
            "updatedAt": DATE_OR_NULL,
        },
    ),
    "audit_logs": doc(
        ["actorId", "actorRole", "action", "collection", "timestamp"],
        {
            "actorId": {"bsonType": ["objectId", "string"]},
            "actorRole": s(20),
            "action": s(60, 1),
            "collection": s(40, 1),
            "documentId": {"bsonType": ["objectId", "string", "null"]},
            "summary": s_or_null(300),
            "before": {"bsonType": ["object", "null"]},
            "after": {"bsonType": ["object", "null"]},
            "ip": s_or_null(64),
            "timestamp": DATE,
        },
    ),
    "booking_day_counters": doc(
        ["_id", "count", "expiresAt"],
        {"count": {"bsonType": ["int", "long"], "minimum": 0}, "expiresAt": DATE},
    ),
    "idempotency_keys": doc(
        ["_id", "requestHash", "status", "body", "createdAt"],
        {
            "requestHash": s(128),
            "status": INT,
            "body": {"bsonType": ["object", "array", "null"]},
            "createdAt": DATE,
        },
    ),
}

YEAR = 365 * 24 * 3600

INDEXES: dict[str, list[IndexModel]] = {
    "bookings": [
        IndexModel(
            [("courtId", ASCENDING), ("slotStart", ASCENDING)],
            name="uniq_confirmed_slot",
            unique=True,
            partialFilterExpression={"status": "confirmed"},
        ),
        IndexModel([("bookerId", ASCENDING), ("slotStart", DESCENDING)], name="booker_newest"),
        IndexModel([("players.userId", ASCENDING), ("slotStart", DESCENDING)], name="player_newest"),
        IndexModel([("clubId", ASCENDING), ("businessDate", ASCENDING), ("status", ASCENDING)], name="club_day"),
        IndexModel([("code", ASCENDING)], name="uniq_code", unique=True),
        IndexModel([("status", ASCENDING), ("slotEnd", ASCENDING)], name="status_end"),
    ],
    "users": [
        IndexModel([("email", ASCENDING)], name="uniq_email", unique=True),
        IndexModel([("username", ASCENDING)], name="uniq_username", unique=True),
        IndexModel([("phone", ASCENDING)], name="uniq_phone", unique=True),
    ],
    "sessions": [
        IndexModel([("refreshTokenHash", ASCENDING)], name="uniq_refresh", unique=True),
        IndexModel([("userId", ASCENDING)], name="session_user"),
        IndexModel([("family", ASCENDING)], name="session_family"),
        IndexModel([("expiresAt", ASCENDING)], name="ttl_expires", expireAfterSeconds=0),
    ],
    "tokens": [
        IndexModel([("tokenHash", ASCENDING)], name="uniq_token", unique=True),
        IndexModel([("expiresAt", ASCENDING)], name="ttl_expires", expireAfterSeconds=0),
    ],
    "clubs": [
        IndexModel([("status", ASCENDING), ("governorate", ASCENDING)], name="status_gov"),
        IndexModel([("slug", ASCENDING)], name="uniq_slug", unique=True),
    ],
    "courts": [IndexModel([("clubId", ASCENDING), ("isActive", ASCENDING)], name="club_active")],
    "payments": [
        IndexModel([("bookingId", ASCENDING), ("createdAt", ASCENDING)], name="booking_ledger"),
    ],
    "waitlist_entries": [
        IndexModel(
            [("clubId", ASCENDING), ("courtId", ASCENDING), ("slotStart", ASCENDING), ("userId", ASCENDING)],
            name="uniq_waitlist",
            unique=True,
        ),
        IndexModel([("clubId", ASCENDING), ("slotStart", ASCENDING)], name="club_slot"),
        IndexModel([("userId", ASCENDING), ("slotStart", ASCENDING)], name="user_slot"),
    ],
    "notifications": [
        IndexModel([("userId", ASCENDING), ("createdAt", DESCENDING)], name="user_newest"),
        IndexModel([("userId", ASCENDING), ("read", ASCENDING)], name="user_unread"),
        IndexModel([("createdAt", ASCENDING)], name="ttl_180d", expireAfterSeconds=180 * 24 * 3600),
    ],
    "reviews": [
        IndexModel([("bookingId", ASCENDING), ("userId", ASCENDING)], name="uniq_booking_user", unique=True),
        IndexModel([("clubId", ASCENDING), ("status", ASCENDING), ("createdAt", DESCENDING)], name="club_reviews"),
        IndexModel(
            [("reportCount", DESCENDING), ("createdAt", DESCENDING)],
            name="reported_queue",
            partialFilterExpression={"status": "visible", "reportCount": {"$gt": 0}},
        ),
    ],
    "audit_logs": [
        IndexModel([("timestamp", ASCENDING)], name="ttl_1y", expireAfterSeconds=YEAR),
        IndexModel([("actorId", ASCENDING), ("timestamp", DESCENDING)], name="actor_time"),
        IndexModel([("collection", ASCENDING), ("documentId", ASCENDING)], name="target"),
        IndexModel([("action", ASCENDING), ("timestamp", DESCENDING)], name="action_time"),
    ],
    "booking_day_counters": [IndexModel([("expiresAt", ASCENDING)], name="ttl_expires", expireAfterSeconds=0)],
    "idempotency_keys": [IndexModel([("createdAt", ASCENDING)], name="ttl_24h", expireAfterSeconds=24 * 3600)],
}

# Indexes that earlier versions created but no query uses (index audit, decision P-33). Each one only cost write
# time and memory: the club and user searches need the substring matches that $text can't do, clubs store no
# coordinates yet (D3), and reports aggregate bookings, not payments. `apply_schema` drops them where they exist.
RETIRED_INDEXES: dict[str, list[str]] = {
    "users": ["user_text"],
    "clubs": ["geo_location", "club_text"],
    "payments": ["club_ledger"],
}

COLLECTIONS = list(VALIDATORS)


async def apply_schema(db: Any) -> dict[str, int]:
    """Create missing collections, (re)apply validators, drop retired indexes and build indexes. Idempotent.

    `db` is a PyMongo AsyncDatabase. Returns {collection: index count} for reporting.
    """
    existing = set(await db.list_collection_names())
    report: dict[str, int] = {}
    for name, validator in VALIDATORS.items():
        if name not in existing:
            await db.create_collection(name, validator=validator, validationLevel="strict", validationAction="error")
        else:
            await db.command("collMod", name, validator=validator, validationLevel="strict", validationAction="error")
        current = {ix["name"] async for ix in await db[name].list_indexes()}
        for retired in RETIRED_INDEXES.get(name, []):
            if retired in current:
                await db[name].drop_index(retired)
        models = INDEXES.get(name, [])
        if models:
            await db[name].create_indexes(models)
        report[name] = len(models)
    return report
