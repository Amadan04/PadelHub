"""/notifications (UC7, FR15)."""

from datetime import datetime
from typing import Any

from fastapi import APIRouter, Depends, Query, Response

from app.auth.deps import CurrentUser, logged_in
from app.core.errors import AppError
from app.db import collections as C
from app.db.collections import oid
from app.models.common import Out
from app.services import jobs
from app.services.notifications import out

router = APIRouter(prefix="/notifications", tags=["notifications"])


class NotificationOut(Out):
    id: str
    type: str
    title: str
    body: str
    data: dict[str, Any]
    actionState: str | None
    read: bool
    createdAt: str


class NotificationPage(Out):
    items: list[NotificationOut]
    nextCursor: str | None


class UnreadOut(Out):
    count: int
    latest: NotificationOut | None


@router.get("", response_model=NotificationPage)
async def list_notifications(
    cursor: str | None = Query(default=None, max_length=40),
    limit: int = Query(default=30, ge=1, le=100),
    user: CurrentUser = Depends(logged_in),
) -> NotificationPage:
    query: dict[str, Any] = {"userId": user.id}
    if cursor:
        try:
            query["createdAt"] = {"$lt": datetime.fromisoformat(cursor.replace("Z", "+00:00"))}
        except ValueError as exc:
            raise AppError("VALIDATION_ERROR", "Bad cursor.", 422) from exc
    docs = [d async for d in C.notifications().find(query).sort("createdAt", -1).limit(limit + 1)]
    more = len(docs) > limit
    docs = docs[:limit]
    items = [NotificationOut(**out(d)) for d in docs]
    return NotificationPage(items=items, nextCursor=items[-1].createdAt if more and items else None)


@router.get("/unread-count", response_model=UnreadOut)
async def unread_count(user: CurrentUser = Depends(logged_in)) -> UnreadOut:
    jobs.maybe_run()  # polled every 30 s by every open app: reminders and prompts go out on time
    count = await C.notifications().count_documents({"userId": user.id, "read": False})
    latest = await C.notifications().find_one({"userId": user.id, "read": False}, sort=[("createdAt", -1)])
    return UnreadOut(count=count, latest=NotificationOut(**out(latest)) if latest else None)


@router.post("/read-all", status_code=204)
async def read_all(user: CurrentUser = Depends(logged_in)) -> Response:
    await C.notifications().update_many({"userId": user.id, "read": False}, {"$set": {"read": True}})
    return Response(status_code=204)


@router.post("/{notification_id}/read", status_code=204)
async def read_one(notification_id: str, user: CurrentUser = Depends(logged_in)) -> Response:
    res = await C.notifications().update_one(
        {"_id": oid(notification_id, "notification"), "userId": user.id}, {"$set": {"read": True}}
    )
    if res.matched_count == 0:
        raise AppError("NOT_FOUND", "That notification doesn't exist.", 404)
    return Response(status_code=204)
