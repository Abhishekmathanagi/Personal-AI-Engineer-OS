"""Taking your data with you, and deleting it."""

from typing import Any

from sqlalchemy import Select, select
from sqlalchemy.orm import Session

from app.core import clock
from app.models import (
    ApplicationEvent,
    AssistantMessage,
    AssistantRun,
    AssistantSuggestion,
    Base,
    Conversation,
    DailyReview,
    DsaProblem,
    Goal,
    Interview,
    JobApplication,
    Project,
    ProjectMilestone,
    ProjectTask,
    Skill,
    SkillEvidence,
    SkillLevelChange,
    StudySession,
    Subject,
    Topic,
    User,
)

OWNED = (
    Subject,
    StudySession,
    Goal,
    DailyReview,
    DsaProblem,
    Skill,
    Project,
    JobApplication,
    Conversation,
    AssistantSuggestion,
    AssistantRun,
)
# Tables without a user of their own, and the table that says whose they are.
PARTS = (
    (Topic, Subject, Topic.subject_id),
    (SkillEvidence, Skill, SkillEvidence.skill_id),
    (SkillLevelChange, Skill, SkillLevelChange.skill_id),
    (ProjectTask, Project, ProjectTask.project_id),
    (ProjectMilestone, Project, ProjectMilestone.project_id),
    (ApplicationEvent, JobApplication, ApplicationEvent.application_id),
    (Interview, JobApplication, Interview.application_id),
    (AssistantMessage, Conversation, AssistantMessage.conversation_id),
)


def export_data(db: Session, user: User) -> dict[str, Any]:
    """Everything saved for this person, table by table."""
    queries: list[tuple[type[Base], Select[Any]]] = [
        (model, select(model).where(model.user_id == user.id)) for model in OWNED
    ]
    queries += [
        (part, select(part).where(link.in_(select(owner.id).where(owner.user_id == user.id))))
        for part, owner, link in PARTS
    ]
    return {
        "exported_at": clock.now(),
        "profile": _row(user),
        **{model.__tablename__: [_row(row) for row in db.scalars(q)] for model, q in queries},
    }


def _row(item: Base) -> dict[str, Any]:
    return {
        column.key: getattr(item, column.key)
        for column in item.__table__.columns
        if column.key != "user_id"
    }


def delete_all_data(db: Session, user: User) -> None:
    """The database removes everything that belongs to the user together with the profile.

    The sign-in itself lives in Supabase, which this app has no permission to delete.
    """
    db.delete(user)
    db.commit()
