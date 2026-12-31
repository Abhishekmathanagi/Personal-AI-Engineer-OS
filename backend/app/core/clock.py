"""One place to read the time, so tests can choose it."""

from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo

from app.models import User

DEFAULT_TIMEZONE = "UTC"


def now() -> datetime:
    return datetime.now(UTC)


def timezone_of(user: User) -> str:
    return user.timezone or DEFAULT_TIMEZONE


def today_for(user: User) -> date:
    """The user's own date. At 1 am in India it is still yesterday in UTC."""
    return now().astimezone(ZoneInfo(timezone_of(user))).date()
