from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import AwareDatetime, Field

from app.schemas.common import LongText, RequestModel, ResponseModel
from app.schemas.subject import TopicRead

SessionType = Literal["learning", "coding", "revision", "project_work", "problem_solving"]
Understanding = Annotated[int, Field(ge=1, le=5)]
DurationMinutes = Annotated[int, Field(ge=1, le=1440)]


class TimerStart(RequestModel):
    subject_id: UUID
    topic_id: UUID | None = None
    session_type: SessionType


class TimerFinish(RequestModel):
    # Lets someone who forgot to stop the timer correct the time. Empty means "use the timer".
    duration_minutes: DurationMinutes | None = None
    learned: LongText = ""
    output: LongText = ""
    understanding: Understanding | None = None


class SessionCreate(RequestModel):
    """A session added by hand, without the timer."""

    subject_id: UUID
    topic_id: UUID | None = None
    session_type: SessionType
    started_at: AwareDatetime
    duration_minutes: DurationMinutes
    learned: LongText = ""
    output: LongText = ""
    understanding: Understanding | None = None


class SessionUpdate(RequestModel):
    """Only the fields that are sent get changed. Defaults here are never used."""

    subject_id: UUID = UUID(int=0)
    topic_id: UUID | None = None
    session_type: SessionType = "learning"
    started_at: AwareDatetime = Field(default_factory=lambda: datetime.now().astimezone())
    duration_minutes: DurationMinutes = 1
    learned: LongText = ""
    output: LongText = ""
    understanding: Understanding | None = None


class SubjectName(ResponseModel):
    id: UUID
    name: str


class SessionRead(ResponseModel):
    id: UUID
    subject: SubjectName
    topic: TopicRead | None
    session_type: SessionType
    started_at: datetime
    ended_at: datetime | None
    duration_seconds: int | None
    learned: str
    output: str
    understanding: int | None


class TimerRead(SessionRead):
    """elapsed_seconds is worked out by the server, so a wrong clock in the browser is harmless."""

    paused: bool
    elapsed_seconds: int


class SessionPage(ResponseModel):
    items: list[SessionRead]
    total: int
    total_seconds: int


class DaySeconds(ResponseModel):
    date: date
    subject_id: UUID
    seconds: int


class TopicSeconds(ResponseModel):
    topic: str
    subject: str
    seconds: int


class StudySummary(ResponseModel):
    start: date
    end: date
    total_seconds: int
    active_days: int
    days: list[DaySeconds]
    top_topics: list[TopicSeconds]
