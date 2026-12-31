from datetime import date
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core import clock
from app.core.clock import today_for
from app.core.errors import AppError
from app.models import DailyReview, User
from app.schemas.daily_review import ReviewInput


def list_reviews(db: Session, user_id: UUID, *, limit: int, offset: int) -> list[DailyReview]:
    query = (
        select(DailyReview)
        .where(DailyReview.user_id == user_id)
        .order_by(DailyReview.review_date.desc())
        .limit(limit)
        .offset(offset)
    )
    return list(db.scalars(query))


def save_review(db: Session, user: User, review_date: date, data: ReviewInput) -> DailyReview:
    """Creates the review for that day, or replaces the answers if there already is one."""
    if review_date > today_for(user):
        raise AppError("You can't review a day that hasn't happened yet.")
    if not any(data.model_dump().values()):
        raise AppError("Answer at least one question.")
    answers = data.model_dump()
    review = db.scalars(
        insert(DailyReview)
        .values(user_id=user.id, review_date=review_date, **answers)
        .on_conflict_do_update(
            index_elements=[DailyReview.user_id, DailyReview.review_date],
            set_={**answers, "updated_at": clock.now()},
        )
        .returning(DailyReview),
        execution_options={"populate_existing": True},
    ).one()
    db.commit()
    return review
