from typing import Annotated
from uuid import UUID
from zoneinfo import available_timezones

from pydantic import AfterValidator, Field, StringConstraints

from app.schemas.common import RequestModel, ResponseModel
from app.schemas.notification import NotificationKind
from app.schemas.study import DurationMinutes


def _known_timezone(value: str) -> str:
    if value not in available_timezones():
        raise ValueError("Unknown timezone")
    return value


class UserRead(ResponseModel):
    id: UUID
    email: str
    display_name: str
    timezone: str | None
    daily_study_minutes: int | None
    muted_notifications: list[NotificationKind]


class UserUpdate(RequestModel):
    """Only the fields that are sent get changed."""

    display_name: Annotated[str, StringConstraints(strip_whitespace=True, max_length=80)] = ""
    timezone: Annotated[str, AfterValidator(_known_timezone)] = "UTC"
    daily_study_minutes: DurationMinutes | None = None
    muted_notifications: Annotated[list[NotificationKind], Field(max_length=4)] = Field(
        default_factory=list
    )
