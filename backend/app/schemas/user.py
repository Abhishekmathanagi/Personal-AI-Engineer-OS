from typing import Annotated
from uuid import UUID
from zoneinfo import available_timezones

from pydantic import AfterValidator, StringConstraints

from app.schemas.common import RequestModel, ResponseModel


def _known_timezone(value: str) -> str:
    if value not in available_timezones():
        raise ValueError("Unknown timezone")
    return value


class UserRead(ResponseModel):
    id: UUID
    email: str
    display_name: str
    timezone: str | None


class UserUpdate(RequestModel):
    """Only the fields that are sent get changed."""

    display_name: Annotated[str, StringConstraints(strip_whitespace=True, max_length=80)] = ""
    timezone: Annotated[str, AfterValidator(_known_timezone)] = "UTC"
