from uuid import UUID

from fastapi import APIRouter, status

from app.api.deps import CurrentUser, DbSession
from app.models import Subject, Topic
from app.schemas.subject import NameInput, SubjectRead, TopicRead
from app.services import subjects as service

router = APIRouter(tags=["subjects"])


@router.get("/subjects", response_model=list[SubjectRead])
def list_subjects(user: CurrentUser, db: DbSession) -> list[Subject]:
    return service.list_subjects(db, user.id)


@router.post("/subjects", response_model=SubjectRead, status_code=status.HTTP_201_CREATED)
def create_subject(body: NameInput, user: CurrentUser, db: DbSession) -> Subject:
    return service.create_subject(db, user.id, body.name)


@router.patch("/subjects/{subject_id}", response_model=SubjectRead)
def rename_subject(subject_id: UUID, body: NameInput, user: CurrentUser, db: DbSession) -> Subject:
    return service.rename_subject(db, user.id, subject_id, body.name)


@router.delete("/subjects/{subject_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_subject(subject_id: UUID, user: CurrentUser, db: DbSession) -> None:
    service.delete_subject(db, user.id, subject_id)


@router.post(
    "/subjects/{subject_id}/topics",
    response_model=TopicRead,
    status_code=status.HTTP_201_CREATED,
)
def create_topic(subject_id: UUID, body: NameInput, user: CurrentUser, db: DbSession) -> Topic:
    return service.create_topic(db, user.id, subject_id, body.name)


@router.patch("/topics/{topic_id}", response_model=TopicRead)
def rename_topic(topic_id: UUID, body: NameInput, user: CurrentUser, db: DbSession) -> Topic:
    return service.rename_topic(db, user.id, topic_id, body.name)


@router.delete("/topics/{topic_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_topic(topic_id: UUID, user: CurrentUser, db: DbSession) -> None:
    service.delete_topic(db, user.id, topic_id)
