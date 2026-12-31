"""Import every model here, so Alembic can see all the tables."""

from app.models.application import ApplicationEvent, Interview, JobApplication
from app.models.base import Base
from app.models.daily_review import DailyReview
from app.models.goal import Goal
from app.models.project import Project, ProjectMilestone, ProjectTask
from app.models.skill import Skill, SkillEvidence, SkillLevelChange
from app.models.study_session import StudySession
from app.models.subject import Subject, Topic
from app.models.user import User

__all__ = [
    "ApplicationEvent",
    "Base",
    "DailyReview",
    "Goal",
    "Interview",
    "JobApplication",
    "Project",
    "ProjectMilestone",
    "ProjectTask",
    "Skill",
    "SkillEvidence",
    "SkillLevelChange",
    "StudySession",
    "Subject",
    "Topic",
    "User",
]
