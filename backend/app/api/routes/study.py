from datetime import date, timedelta
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query, status

from app.api.deps import CurrentUser, DbSession, Limit, Offset
from app.core.clock import today_for
from app.models import StudySession
from app.schemas.study import (
    SessionCreate,
    SessionPage,
    SessionRead,
    SessionUpdate,
    StudySummary,
    TimerFinish,
    TimerRead,
    TimerStart,
)
from app.services import study as service

router = APIRouter(prefix="/study", tags=["study"])


@router.get("/timer")
def read_timer(user: CurrentUser, db: DbSession) -> TimerRead | None:
    return service.get_timer(db, user.id)


@router.post("/timer", status_code=status.HTTP_201_CREATED)
def start_timer(body: TimerStart, user: CurrentUser, db: DbSession) -> TimerRead:
    return service.start_timer(db, user.id, body)


@router.post("/timer/pause")
def pause_timer(user: CurrentUser, db: DbSession) -> TimerRead:
    return service.pause_timer(db, user.id)


@router.post("/timer/resume")
def resume_timer(user: CurrentUser, db: DbSession) -> TimerRead:
    return service.resume_timer(db, user.id)


@router.post("/timer/finish", response_model=SessionRead)
def finish_timer(body: TimerFinish, user: CurrentUser, db: DbSession) -> StudySession:
    return service.finish_timer(db, user.id, body)


@router.delete("/timer", status_code=status.HTTP_204_NO_CONTENT)
def cancel_timer(user: CurrentUser, db: DbSession) -> None:
    service.cancel_timer(db, user.id)


@router.get("/sessions")
def list_sessions(
    user: CurrentUser,
    db: DbSession,
    start: date | None = None,
    end: date | None = None,
    subject_id: UUID | None = None,
    search: Annotated[str, Query(max_length=100)] = "",
    limit: Limit = 20,
    offset: Offset = 0,
) -> SessionPage:
    return service.list_sessions(
        db,
        user,
        start=start,
        end=end,
        subject_id=subject_id,
        search=search.strip(),
        limit=limit,
        offset=offset,
    )


@router.post("/sessions", response_model=SessionRead, status_code=status.HTTP_201_CREATED)
def create_session(body: SessionCreate, user: CurrentUser, db: DbSession) -> StudySession:
    return service.create_session(db, user.id, body)


@router.patch("/sessions/{session_id}", response_model=SessionRead)
def update_session(
    session_id: UUID, body: SessionUpdate, user: CurrentUser, db: DbSession
) -> StudySession:
    return service.update_session(db, user.id, session_id, body)


@router.delete("/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_session(session_id: UUID, user: CurrentUser, db: DbSession) -> None:
    service.delete_session(db, user.id, session_id)


@router.get("/summary")
def read_summary(
    user: CurrentUser,
    db: DbSession,
    days: Annotated[int, Query(ge=1, le=366)] = 7,
    end: date | None = None,
) -> StudySummary:
    """Totals for a number of days, ending today unless another end date is given."""
    last_day = end or today_for(user)
    return service.summarize(db, user, last_day - timedelta(days=days - 1), last_day)
