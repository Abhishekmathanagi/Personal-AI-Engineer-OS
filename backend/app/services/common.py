from datetime import date, datetime
from typing import Any

from sqlalchemy import ColumnElement, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import InstrumentedAttribute, Session

from app.core.clock import timezone_of, today_for
from app.core.errors import AppError, ConflictError
from app.models import User


def local_day(
    user: User, column: InstrumentedAttribute[datetime] | InstrumentedAttribute[Any]
) -> ColumnElement[date]:
    """The user's own date for a time stored in UTC."""
    return func.date(func.timezone(timezone_of(user), column))


def relative_day(day: date, today: date) -> str:
    """Words for a date, such as "in 3 days" or "yesterday"."""
    days = (day - today).days
    near = {-1: "yesterday", 0: "today", 1: "tomorrow"}
    return near.get(days) or (f"in {days} days" if days > 0 else f"{-days} days ago")


def percent(part: int, whole: int, *, enough: bool = True) -> int | None:
    """None when there is too little data for a percentage to mean anything."""
    return round(100 * part / whole) if whole and enough else None


def commit_unique(db: Session, duplicate_message: str) -> None:
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise ConflictError(duplicate_message) from error


def refuse_future(user: User, day: date | None) -> None:
    if day and day > today_for(user):
        raise AppError("That date is in the future.")
