from datetime import date

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.clock import today_for
from app.core.errors import AppError, ConflictError
from app.models import User


def commit_unique(db: Session, duplicate_message: str) -> None:
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise ConflictError(duplicate_message) from error


def refuse_future(user: User, day: date | None) -> None:
    if day and day > today_for(user):
        raise AppError("That date is in the future.")
