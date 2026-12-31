from datetime import date

from fastapi import APIRouter

from app.api.deps import CurrentUser, DbSession, Limit, Offset
from app.models import DailyReview
from app.schemas.daily_review import ReviewInput, ReviewRead
from app.services import daily_reviews as service

router = APIRouter(prefix="/reviews", tags=["daily reviews"])


@router.get("", response_model=list[ReviewRead])
def list_reviews(
    user: CurrentUser, db: DbSession, limit: Limit = 30, offset: Offset = 0
) -> list[DailyReview]:
    return service.list_reviews(db, user.id, limit=limit, offset=offset)


@router.put("/{review_date}", response_model=ReviewRead)
def save_review(
    review_date: date, body: ReviewInput, user: CurrentUser, db: DbSession
) -> DailyReview:
    return service.save_review(db, user, review_date, body)
