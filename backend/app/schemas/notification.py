from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import Field, StringConstraints

from app.schemas.common import RequestModel, ResponseModel

NotificationKind = Literal["goal", "project", "application", "streak"]


class NotificationItem(ResponseModel):
    key: str
    kind: NotificationKind
    id: UUID | None  # the goal, project or application to open
    title: str
    detail: str
    day: date
    at: datetime | None  # only interviews have a time
    late: bool
    read: bool


class NotificationsRead(RequestModel):
    keys: Annotated[
        list[Annotated[str, StringConstraints(max_length=200)]], Field(min_length=1, max_length=100)
    ]
