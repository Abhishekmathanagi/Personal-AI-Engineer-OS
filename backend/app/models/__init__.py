"""Import every model here, so Alembic can see all the tables."""

from app.models.base import Base
from app.models.subject import Subject, Topic
from app.models.user import User

__all__ = ["Base", "Subject", "Topic", "User"]
