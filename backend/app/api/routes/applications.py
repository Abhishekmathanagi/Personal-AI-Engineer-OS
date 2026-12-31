from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query, status

from app.api.deps import CurrentUser, DbSession, Limit, Offset
from app.models import JobApplication
from app.schemas.application import (
    AgendaItem,
    ApplicationCreate,
    ApplicationDetail,
    ApplicationPage,
    ApplicationStats,
    ApplicationStatus,
    ApplicationUpdate,
    InterviewCreate,
    InterviewUpdate,
    WorkMode,
)
from app.services import applications as service

router = APIRouter(prefix="/applications", tags=["applications"])
CREATED = status.HTTP_201_CREATED


@router.get("")
def list_applications(
    user: CurrentUser,
    db: DbSession,
    status: ApplicationStatus | None = None,
    work_mode: WorkMode | None = None,
    search: Annotated[str, Query(max_length=100)] = "",
    limit: Limit = 50,
    offset: Offset = 0,
) -> ApplicationPage:
    return service.list_applications(
        db,
        user.id,
        status=status,
        work_mode=work_mode,
        search=search,
        limit=limit,
        offset=offset,
    )


@router.post("", response_model=ApplicationDetail, status_code=CREATED)
def create_application(body: ApplicationCreate, user: CurrentUser, db: DbSession) -> JobApplication:
    return service.create_application(db, user, body)


@router.get("/stats")
def read_stats(user: CurrentUser, db: DbSession) -> ApplicationStats:
    return service.application_stats(db, user)


@router.get("/agenda")
def read_agenda(user: CurrentUser, db: DbSession) -> list[AgendaItem]:
    return service.agenda(db, user)


@router.get("/{application_id}", response_model=ApplicationDetail)
def read_application(application_id: UUID, user: CurrentUser, db: DbSession) -> JobApplication:
    return service.get_application(db, user.id, application_id)


@router.patch("/{application_id}", response_model=ApplicationDetail)
def update_application(
    application_id: UUID, body: ApplicationUpdate, user: CurrentUser, db: DbSession
) -> JobApplication:
    return service.update_application(db, user, application_id, body)


@router.delete("/{application_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_application(application_id: UUID, user: CurrentUser, db: DbSession) -> None:
    service.delete_application(db, user.id, application_id)


@router.post("/{application_id}/interviews", response_model=ApplicationDetail, status_code=CREATED)
def add_interview(
    application_id: UUID, body: InterviewCreate, user: CurrentUser, db: DbSession
) -> JobApplication:
    return service.add_interview(db, user, application_id, body)


@router.patch("/{application_id}/interviews/{interview_id}", response_model=ApplicationDetail)
def update_interview(
    application_id: UUID,
    interview_id: UUID,
    body: InterviewUpdate,
    user: CurrentUser,
    db: DbSession,
) -> JobApplication:
    return service.update_interview(db, user.id, application_id, interview_id, body)


@router.delete("/{application_id}/interviews/{interview_id}", response_model=ApplicationDetail)
def delete_interview(
    application_id: UUID, interview_id: UUID, user: CurrentUser, db: DbSession
) -> JobApplication:
    return service.delete_interview(db, user.id, application_id, interview_id)
