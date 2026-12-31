from datetime import date
from statistics import mean
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core import clock
from app.core.clock import today_for
from app.core.errors import AppError, NotFoundError
from app.models import Project, ProjectMilestone, ProjectTask, User
from app.schemas.project import (
    MilestoneCreate,
    MilestoneUpdate,
    ProjectCreate,
    ProjectStats,
    ProjectUpdate,
    TaskCreate,
    TaskUpdate,
)

ACTIVE = {"planning", "in_progress", "review"}
CLOSED = {"completed", "archived"}


def list_projects(db: Session, user_id: UUID) -> list[Project]:
    query = (
        select(Project)
        .where(Project.user_id == user_id)
        .order_by(Project.priority.desc(), Project.updated_at.desc())
        .options(selectinload(Project.tasks))
    )
    return list(db.scalars(query))


def projects_due_by(db: Session, user_id: UUID, day: date, *, limit: int) -> list[Project]:
    """Active projects with a deadline on that day or earlier."""
    query = (
        select(Project)
        .where(Project.user_id == user_id, Project.status.in_(ACTIVE), Project.deadline <= day)
        .order_by(Project.deadline, Project.priority.desc())
        .options(selectinload(Project.tasks))
        .limit(limit)
    )
    return list(db.scalars(query))


def get_project(db: Session, user_id: UUID, project_id: UUID) -> Project:
    project = db.scalar(select(Project).where(Project.id == project_id, Project.user_id == user_id))
    if project is None:
        raise NotFoundError("That project doesn't exist.")
    return project


def project_stats(db: Session, user: User) -> ProjectStats:
    projects = list_projects(db, user.id)
    today = today_for(user)
    durations = [
        (project.completed_on - project.start_date).days
        for project in projects
        if project.completed_on and project.start_date and project.completed_on > project.start_date
    ]
    return ProjectStats(
        total=len(projects),
        active=sum(project.status in ACTIVE for project in projects),
        completed=sum(project.completed_on is not None for project in projects),
        delayed=sum(
            project.deadline is not None
            and project.deadline < today
            and project.status not in CLOSED
            for project in projects
        ),
        average_days=round(mean(durations)) if durations else None,
    )


def create_project(db: Session, user: User, data: ProjectCreate) -> Project:
    project = Project(user_id=user.id, **data.model_dump())
    _check_and_date(project, user)
    db.add(project)
    db.commit()
    return project


def update_project(db: Session, user: User, project_id: UUID, data: ProjectUpdate) -> Project:
    project = get_project(db, user.id, project_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(project, field, value)
    _check_and_date(project, user)
    db.commit()
    return project


def _check_and_date(project: Project, user: User) -> None:
    if project.start_date and project.deadline and project.deadline < project.start_date:
        raise AppError("The deadline is before the start date.")
    if project.status == "completed":
        project.completed_on = project.completed_on or today_for(user)
    elif project.status != "archived":  # an archived project may well have been finished
        project.completed_on = None


def delete_project(db: Session, user_id: UUID, project_id: UUID) -> None:
    db.delete(get_project(db, user_id, project_id))
    db.commit()


def add_task(db: Session, user_id: UUID, project_id: UUID, data: TaskCreate) -> Project:
    project = get_project(db, user_id, project_id)
    task = ProjectTask(**data.model_dump())
    _set_task_time(task)
    project.tasks.append(task)
    return _save(db, project)


def update_task(
    db: Session, user_id: UUID, project_id: UUID, task_id: UUID, data: TaskUpdate
) -> Project:
    project = get_project(db, user_id, project_id)
    task = _find(project.tasks, task_id, "task")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(task, field, value)
    _set_task_time(task)
    return _save(db, project)


def _set_task_time(task: ProjectTask) -> None:
    task.completed_at = (task.completed_at or clock.now()) if task.status == "done" else None


def delete_task(db: Session, user_id: UUID, project_id: UUID, task_id: UUID) -> Project:
    project = get_project(db, user_id, project_id)
    project.tasks.remove(_find(project.tasks, task_id, "task"))
    return _save(db, project)


def add_milestone(db: Session, user_id: UUID, project_id: UUID, data: MilestoneCreate) -> Project:
    project = get_project(db, user_id, project_id)
    project.milestones.append(ProjectMilestone(**data.model_dump()))
    return _save(db, project)


def update_milestone(
    db: Session, user_id: UUID, project_id: UUID, milestone_id: UUID, data: MilestoneUpdate
) -> Project:
    project = get_project(db, user_id, project_id)
    milestone = _find(project.milestones, milestone_id, "milestone")
    changes = data.model_dump(exclude_unset=True)
    completed = changes.pop("completed", milestone.completed_at is not None)
    milestone.completed_at = (milestone.completed_at or clock.now()) if completed else None
    for field, value in changes.items():
        setattr(milestone, field, value)
    return _save(db, project)


def delete_milestone(db: Session, user_id: UUID, project_id: UUID, milestone_id: UUID) -> Project:
    project = get_project(db, user_id, project_id)
    project.milestones.remove(_find(project.milestones, milestone_id, "milestone"))
    return _save(db, project)


def _find[Item: (ProjectTask, ProjectMilestone)](
    items: list[Item], item_id: UUID, name: str
) -> Item:
    for item in items:
        if item.id == item_id:
            return item
    raise NotFoundError(f"That {name} doesn't exist.")


def _save(db: Session, project: Project) -> Project:
    """Work inside a project also counts as an update to it."""
    project.updated_at = clock.now()
    db.commit()
    db.refresh(project)  # puts tasks and milestones back in order
    return project
