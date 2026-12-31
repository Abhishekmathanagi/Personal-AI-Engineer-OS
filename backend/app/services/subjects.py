"""Every query here filters by user_id, so nobody can reach another person's data."""

from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.core.errors import ConflictError, NotFoundError
from app.models import Subject, Topic


def list_subjects(db: Session, user_id: UUID) -> list[Subject]:
    query = (
        select(Subject)
        .where(Subject.user_id == user_id)
        .order_by(Subject.position, Subject.name)
        .options(selectinload(Subject.topics))
    )
    return list(db.scalars(query))


def get_subject(db: Session, user_id: UUID, subject_id: UUID) -> Subject:
    subject = db.scalar(select(Subject).where(Subject.id == subject_id, Subject.user_id == user_id))
    if subject is None:
        # The same answer whether it is missing or someone else's, so IDs can't be probed.
        raise NotFoundError("That subject doesn't exist.")
    return subject


def get_topic(db: Session, user_id: UUID, topic_id: UUID) -> Topic:
    topic = db.scalar(
        select(Topic).join(Topic.subject).where(Topic.id == topic_id, Subject.user_id == user_id)
    )
    if topic is None:
        raise NotFoundError("That topic doesn't exist.")
    return topic


def create_subject(db: Session, user_id: UUID, name: str) -> Subject:
    last = db.scalar(select(func.max(Subject.position)).where(Subject.user_id == user_id))
    subject = Subject(user_id=user_id, name=name, position=_next(last))
    db.add(subject)
    _commit_unique(db, f'You already have a subject called "{name}".')
    return subject


def create_topic(db: Session, user_id: UUID, subject_id: UUID, name: str) -> Topic:
    subject = get_subject(db, user_id, subject_id)
    last = db.scalar(select(func.max(Topic.position)).where(Topic.subject_id == subject.id))
    topic = Topic(subject_id=subject.id, name=name, position=_next(last))
    db.add(topic)
    _commit_unique(db, f'"{subject.name}" already has a topic called "{name}".')
    return topic


def rename_subject(db: Session, user_id: UUID, subject_id: UUID, name: str) -> Subject:
    subject = get_subject(db, user_id, subject_id)
    subject.name = name
    _commit_unique(db, f'You already have a subject called "{name}".')
    return subject


def rename_topic(db: Session, user_id: UUID, topic_id: UUID, name: str) -> Topic:
    topic = get_topic(db, user_id, topic_id)
    topic.name = name
    _commit_unique(db, f'This subject already has a topic called "{name}".')
    return topic


def delete_subject(db: Session, user_id: UUID, subject_id: UUID) -> None:
    subject = get_subject(db, user_id, subject_id)
    db.delete(subject)
    _commit_unless_used(db, subject.name)


def delete_topic(db: Session, user_id: UUID, topic_id: UUID) -> None:
    topic = get_topic(db, user_id, topic_id)
    db.delete(topic)
    _commit_unless_used(db, topic.name)


def _next(last_position: int | None) -> int:
    return 0 if last_position is None else last_position + 1


def _commit_unless_used(db: Session, name: str) -> None:
    """The database refuses to delete a subject or topic that study sessions still use."""
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise ConflictError(
            f'"{name}" has study sessions. Move them to another subject or delete them first.'
        ) from error


def _commit_unique(db: Session, duplicate_message: str) -> None:
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise ConflictError(duplicate_message) from error
