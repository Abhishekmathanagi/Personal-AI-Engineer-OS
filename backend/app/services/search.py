"""One search across everything the user has saved."""

from zoneinfo import ZoneInfo

from sqlalchemy import func, or_, select
from sqlalchemy.orm import InstrumentedAttribute, Session

from app.core.clock import timezone_of
from app.models import DsaProblem, Goal, JobApplication, Project, ProjectTask, Skill, User
from app.schemas.search import SearchResult
from app.services.skills import LEVEL_NAMES
from app.services.study import list_sessions

PER_KIND = 5
TITLE_LENGTH = 100


def search_everything(db: Session, user: User, text: str) -> list[SearchResult]:
    def matches(*columns: InstrumentedAttribute[str]):  # type: ignore[no-untyped-def]
        return or_(*(column.icontains(text, autoescape=True) for column in columns))

    projects = db.scalars(
        select(Project)
        .where(
            Project.user_id == user.id,
            matches(Project.name, Project.description)
            | func.array_to_string(Project.tech_stack, " ").icontains(text, autoescape=True),
        )
        .order_by(Project.updated_at.desc())
        .limit(PER_KIND)
    )
    tasks = db.execute(
        select(ProjectTask.id, ProjectTask.title, Project.id, Project.name)
        .join(Project, Project.id == ProjectTask.project_id)
        .where(Project.user_id == user.id, matches(ProjectTask.title, ProjectTask.description))
        .order_by(ProjectTask.completed_at.desc().nulls_first(), ProjectTask.created_at.desc())
        .limit(PER_KIND)
    )
    applications = db.scalars(
        select(JobApplication)
        .where(
            JobApplication.user_id == user.id,
            matches(JobApplication.company, JobApplication.role, JobApplication.location),
        )
        .order_by(JobApplication.updated_at.desc())
        .limit(PER_KIND)
    )
    skills = db.scalars(
        select(Skill)
        .where(Skill.user_id == user.id, matches(Skill.name, Skill.description, Skill.notes))
        .order_by(Skill.name)
        .limit(PER_KIND)
    )
    goals = db.scalars(
        select(Goal)
        .where(Goal.user_id == user.id, matches(Goal.title, Goal.description))
        .order_by(Goal.completed_at.is_not(None), Goal.due_date.desc())
        .limit(PER_KIND)
    )
    problems = db.scalars(
        select(DsaProblem)
        .where(DsaProblem.user_id == user.id, matches(DsaProblem.title, DsaProblem.topic))
        .order_by(DsaProblem.practiced_on.desc())
        .limit(PER_KIND)
    )
    return [
        *(
            SearchResult(kind="project", id=item.id, title=item.name, detail=_words(item.status))
            for item in projects
        ),
        *(
            SearchResult(kind="task", id=task_id, project_id=project_id, title=title, detail=name)
            for task_id, title, project_id, name in tasks
        ),
        *(
            SearchResult(kind="application", id=item.id, title=item.company, detail=item.role)
            for item in applications
        ),
        *(
            SearchResult(kind="skill", id=item.id, title=item.name, detail=LEVEL_NAMES[item.level])
            for item in skills
        ),
        *(
            SearchResult(
                kind="goal",
                id=item.id,
                title=item.title,
                detail="Done" if item.completed_at else "Open",
                day=item.due_date,
            )
            for item in goals
        ),
        *_sessions(db, user, text),
        *(
            SearchResult(
                kind="problem",
                id=item.id,
                title=item.title,
                detail=item.topic,
                day=item.practiced_on,
            )
            for item in problems
        ),
    ]


def _words(status: str) -> str:
    return status.replace("_", " ").capitalize()


def _sessions(db: Session, user: User, text: str) -> list[SearchResult]:
    page = list_sessions(
        db,
        user,
        start=None,
        end=None,
        subject_id=None,
        search=text,
        limit=PER_KIND,
        offset=0,
    )
    results = []
    for item in page.items:
        name = item.topic.name if item.topic else item.subject.name
        first_line = item.learned.split("\n")[0][:TITLE_LENGTH]
        results.append(
            SearchResult(
                kind="session",
                id=item.id,
                title=first_line or name,
                detail=name if first_line else item.subject.name,
                day=item.started_at.astimezone(ZoneInfo(timezone_of(user))).date(),
            )
        )
    return results
