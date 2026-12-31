from uuid import UUID

from fastapi import APIRouter, status

from app.api.deps import CurrentUser, DbSession
from app.models import Project
from app.schemas.project import (
    MilestoneCreate,
    MilestoneUpdate,
    ProjectCreate,
    ProjectDetail,
    ProjectRead,
    ProjectStats,
    ProjectUpdate,
    TaskCreate,
    TaskUpdate,
)
from app.services import projects as service

router = APIRouter(prefix="/projects", tags=["projects"])
CREATED = status.HTTP_201_CREATED


@router.get("", response_model=list[ProjectRead])
def list_projects(user: CurrentUser, db: DbSession) -> list[Project]:
    return service.list_projects(db, user.id)


@router.post("", response_model=ProjectDetail, status_code=CREATED)
def create_project(body: ProjectCreate, user: CurrentUser, db: DbSession) -> Project:
    return service.create_project(db, user, body)


@router.get("/stats")
def read_stats(user: CurrentUser, db: DbSession) -> ProjectStats:
    return service.project_stats(db, user)


@router.get("/{project_id}", response_model=ProjectDetail)
def read_project(project_id: UUID, user: CurrentUser, db: DbSession) -> Project:
    return service.get_project(db, user.id, project_id)


@router.patch("/{project_id}", response_model=ProjectDetail)
def update_project(
    project_id: UUID, body: ProjectUpdate, user: CurrentUser, db: DbSession
) -> Project:
    return service.update_project(db, user, project_id, body)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: UUID, user: CurrentUser, db: DbSession) -> None:
    service.delete_project(db, user.id, project_id)


@router.post("/{project_id}/tasks", response_model=ProjectDetail, status_code=CREATED)
def add_task(project_id: UUID, body: TaskCreate, user: CurrentUser, db: DbSession) -> Project:
    return service.add_task(db, user.id, project_id, body)


@router.patch("/{project_id}/tasks/{task_id}", response_model=ProjectDetail)
def update_task(
    project_id: UUID, task_id: UUID, body: TaskUpdate, user: CurrentUser, db: DbSession
) -> Project:
    return service.update_task(db, user.id, project_id, task_id, body)


@router.delete("/{project_id}/tasks/{task_id}", response_model=ProjectDetail)
def delete_task(project_id: UUID, task_id: UUID, user: CurrentUser, db: DbSession) -> Project:
    return service.delete_task(db, user.id, project_id, task_id)


@router.post("/{project_id}/milestones", response_model=ProjectDetail, status_code=CREATED)
def add_milestone(
    project_id: UUID, body: MilestoneCreate, user: CurrentUser, db: DbSession
) -> Project:
    return service.add_milestone(db, user.id, project_id, body)


@router.patch("/{project_id}/milestones/{milestone_id}", response_model=ProjectDetail)
def update_milestone(
    project_id: UUID, milestone_id: UUID, body: MilestoneUpdate, user: CurrentUser, db: DbSession
) -> Project:
    return service.update_milestone(db, user.id, project_id, milestone_id, body)


@router.delete("/{project_id}/milestones/{milestone_id}", response_model=ProjectDetail)
def delete_milestone(
    project_id: UUID, milestone_id: UUID, user: CurrentUser, db: DbSession
) -> Project:
    return service.delete_milestone(db, user.id, project_id, milestone_id)
