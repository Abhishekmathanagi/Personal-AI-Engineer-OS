"""The study timer, session history and study totals."""

from datetime import date, datetime, timedelta
from uuid import UUID

from sqlalchemy import ColumnElement, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core import clock
from app.core.clock import timezone_of
from app.core.errors import AppError, ConflictError, NotFoundError
from app.models import StudySession, Subject, Topic, User
from app.schemas.study import (
    DaySeconds,
    SessionCreate,
    SessionPage,
    SessionRead,
    SessionUpdate,
    StudySummary,
    TimerFinish,
    TimerRead,
    TimerStart,
    TopicSeconds,
)
from app.services.subjects import get_subject, get_topic

MAX_SESSION_SECONDS = 24 * 60 * 60
TOP_TOPICS = 5


# --- Timer ---


def elapsed_seconds(session: StudySession) -> int:
    """Time studied so far: from start until now (or the pause), without earlier pauses."""
    until = session.paused_at or clock.now()
    seconds = int((until - session.started_at).total_seconds()) - session.paused_seconds
    return min(max(seconds, 0), MAX_SESSION_SECONDS)


def _read_timer(session: StudySession) -> TimerRead:
    return TimerRead.model_validate(
        {
            **SessionRead.model_validate(session).model_dump(),
            "paused": session.paused_at is not None,
            "elapsed_seconds": elapsed_seconds(session),
        }
    )


def _find_running(db: Session, user_id: UUID) -> StudySession | None:
    # The lock makes two quick clicks (or two tabs) take turns, so a pause is never counted twice.
    return db.scalar(
        select(StudySession)
        .where(StudySession.user_id == user_id, StudySession.ended_at.is_(None))
        .with_for_update(of=StudySession)
    )


def _require_running(db: Session, user_id: UUID) -> StudySession:
    session = _find_running(db, user_id)
    if session is None:
        raise NotFoundError("No timer is running.")
    return session


def get_timer(db: Session, user_id: UUID) -> TimerRead | None:
    session = db.scalar(
        select(StudySession).where(StudySession.user_id == user_id, StudySession.ended_at.is_(None))
    )
    return _read_timer(session) if session else None


def start_timer(db: Session, user_id: UUID, data: TimerStart) -> TimerRead:
    _check_topic(db, user_id, data.subject_id, data.topic_id)
    session = StudySession(user_id=user_id, started_at=clock.now(), **data.model_dump())
    db.add(session)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise ConflictError("A timer is already running. Finish or cancel it first.") from error
    db.refresh(session)
    return _read_timer(session)


def pause_timer(db: Session, user_id: UUID) -> TimerRead:
    session = _require_running(db, user_id)
    if session.paused_at is None:
        session.paused_at = clock.now()
    db.commit()
    return _read_timer(session)


def resume_timer(db: Session, user_id: UUID) -> TimerRead:
    session = _require_running(db, user_id)
    if session.paused_at is not None:
        session.paused_seconds += int((clock.now() - session.paused_at).total_seconds())
        session.paused_at = None
    db.commit()
    return _read_timer(session)


def finish_timer(db: Session, user_id: UUID, data: TimerFinish) -> StudySession:
    session = _require_running(db, user_id)
    if data.duration_minutes is not None:
        wall_clock = int((clock.now() - session.started_at).total_seconds())
        seconds = data.duration_minutes * 60
        # Rounding up to the next full minute is fine. More than that never happened.
        if seconds > wall_clock + 60:
            raise AppError("That's longer than the timer has been running.")
        session.duration_seconds = seconds
    else:
        session.duration_seconds = elapsed_seconds(session)
    session.ended_at = clock.now()
    session.paused_at = None
    session.learned = data.learned
    session.output = data.output
    session.understanding = data.understanding
    db.commit()
    return session


def cancel_timer(db: Session, user_id: UUID) -> None:
    db.delete(_require_running(db, user_id))
    db.commit()


# --- History ---


def study_day(user: User) -> ColumnElement[date]:
    """A session belongs to the local day it started on."""
    return func.date(func.timezone(timezone_of(user), StudySession.started_at))


def _finished(user: User) -> list[ColumnElement[bool]]:
    return [StudySession.user_id == user.id, StudySession.ended_at.is_not(None)]


def list_sessions(
    db: Session,
    user: User,
    *,
    start: date | None,
    end: date | None,
    subject_id: UUID | None,
    search: str,
    limit: int,
    offset: int,
) -> SessionPage:
    filters = _finished(user)
    if start:
        filters.append(study_day(user) >= start)
    if end:
        filters.append(study_day(user) <= end)
    if subject_id:
        filters.append(StudySession.subject_id == subject_id)
    if search:
        # Matching a subject or topic name uses a subquery, which keeps the count query simple.
        filters.append(
            or_(
                StudySession.learned.icontains(search, autoescape=True),
                StudySession.output.icontains(search, autoescape=True),
                StudySession.subject_id.in_(
                    select(Subject.id).where(Subject.name.icontains(search, autoescape=True))
                ),
                StudySession.topic_id.in_(
                    select(Topic.id).where(Topic.name.icontains(search, autoescape=True))
                ),
            )
        )
    total, total_seconds = db.execute(
        select(
            func.count(StudySession.id), func.coalesce(func.sum(StudySession.duration_seconds), 0)
        ).where(*filters)
    ).one()
    sessions = db.scalars(
        select(StudySession)
        .where(*filters)
        .order_by(StudySession.started_at.desc(), StudySession.id)
        .limit(limit)
        .offset(offset)
    )
    return SessionPage(
        items=[SessionRead.model_validate(session) for session in sessions],
        total=total,
        total_seconds=total_seconds,
    )


def get_session(db: Session, user_id: UUID, session_id: UUID) -> StudySession:
    session = db.scalar(
        select(StudySession).where(StudySession.id == session_id, StudySession.user_id == user_id)
    )
    if session is None:
        raise NotFoundError("That study session doesn't exist.")
    return session


def create_session(db: Session, user_id: UUID, data: SessionCreate) -> StudySession:
    _check_topic(db, user_id, data.subject_id, data.topic_id)
    fields = data.model_dump(exclude={"duration_minutes"})
    session = StudySession(user_id=user_id, **fields)
    _set_duration(session, data.duration_minutes * 60)
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def update_session(
    db: Session, user_id: UUID, session_id: UUID, data: SessionUpdate
) -> StudySession:
    session = get_session(db, user_id, session_id)
    changes = data.model_dump(exclude_unset=True)
    minutes = changes.pop("duration_minutes", None)
    if session.ended_at is None and (minutes is not None or "started_at" in changes):
        raise AppError("Finish the timer before changing its time.")
    if "subject_id" in changes or "topic_id" in changes:
        # A topic from the old subject no longer fits, so a new subject clears it.
        subject_id = changes.get("subject_id", session.subject_id)
        same_subject = subject_id == session.subject_id
        changes.setdefault("topic_id", session.topic_id if same_subject else None)
        _check_topic(db, user_id, subject_id, changes["topic_id"])
    for field, value in changes.items():
        setattr(session, field, value)
    if session.duration_seconds is not None and (minutes is not None or "started_at" in changes):
        _set_duration(session, minutes * 60 if minutes else session.duration_seconds)
    db.commit()
    db.refresh(session)
    return session


def delete_session(db: Session, user_id: UUID, session_id: UUID) -> None:
    db.delete(get_session(db, user_id, session_id))
    db.commit()


def _set_duration(session: StudySession, seconds: int) -> None:
    ended_at: datetime = session.started_at + timedelta(seconds=seconds)
    # A minute of slack, because a form can only pick whole minutes.
    if ended_at > clock.now() + timedelta(minutes=1):
        raise AppError("A study session can't end in the future.")
    session.duration_seconds = seconds
    session.ended_at = ended_at


def _check_topic(db: Session, user_id: UUID, subject_id: UUID, topic_id: UUID | None) -> None:
    """Both must belong to this user, and the topic to that subject."""
    get_subject(db, user_id, subject_id)
    if topic_id and get_topic(db, user_id, topic_id).subject_id != subject_id:
        raise AppError("That topic belongs to a different subject.")


# --- Totals ---


def seconds_by_day(db: Session, user: User, start: date, end: date) -> list[DaySeconds]:
    day = study_day(user)
    rows = db.execute(
        select(day, StudySession.subject_id, func.sum(StudySession.duration_seconds))
        .where(*_finished(user), day.between(start, end))
        .group_by(day, StudySession.subject_id)
        .order_by(day)
    )
    return [DaySeconds(date=row[0], subject_id=row[1], seconds=row[2]) for row in rows]


def summarize(db: Session, user: User, start: date, end: date) -> StudySummary:
    days = seconds_by_day(db, user, start, end)
    seconds = func.sum(StudySession.duration_seconds)
    topics = db.execute(
        select(Topic.name, Subject.name, seconds)
        .join(StudySession, StudySession.topic_id == Topic.id)
        .join(Subject, Topic.subject_id == Subject.id)
        .where(*_finished(user), study_day(user).between(start, end))
        .group_by(Topic.id, Topic.name, Subject.name)
        .order_by(seconds.desc(), Topic.name)
        .limit(TOP_TOPICS)
    )
    return StudySummary(
        start=start,
        end=end,
        total_seconds=sum(item.seconds for item in days),
        active_days=len({item.date for item in days}),
        days=days,
        top_topics=[TopicSeconds(topic=t, subject=s, seconds=n) for t, s, n in topics],
    )
