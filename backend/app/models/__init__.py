"""Import every model here, so Alembic can see all the tables."""

from app.models.base import Base
from app.models.daily_review import DailyReview
from app.models.goal import Goal
from app.models.study_session import StudySession
from app.models.subject import Subject, Topic
from app.models.user import User

__all__ = ["Base", "DailyReview", "Goal", "StudySession", "Subject", "Topic", "User"]
