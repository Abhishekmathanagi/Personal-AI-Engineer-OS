from typing import Annotated

from fastapi import APIRouter, Query
from pydantic import StringConstraints

from app.api.deps import CurrentUser, DbSession
from app.schemas.notification import NotificationItem, NotificationsRead
from app.schemas.search import SearchResult
from app.services.notifications import list_notifications, mark_read
from app.services.search import search_everything

router = APIRouter(tags=["workspace"])
SearchText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)]


@router.get("/search")
def search(
    q: Annotated[SearchText, Query()], user: CurrentUser, db: DbSession
) -> list[SearchResult]:
    return search_everything(db, user, q)


@router.get("/notifications")
def read_notifications(user: CurrentUser, db: DbSession) -> list[NotificationItem]:
    return list_notifications(db, user)


@router.post("/notifications/read")
def mark_notifications_read(
    body: NotificationsRead, user: CurrentUser, db: DbSession
) -> list[NotificationItem]:
    return mark_read(db, user, body.keys)
