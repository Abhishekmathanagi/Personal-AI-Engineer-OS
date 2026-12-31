from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import AwareDatetime, StringConstraints

from app.schemas.common import Link, LongText, Name, RequestModel, ResponseModel, ShortText

ApplicationStatus = Literal[
    "saved", "applied", "assessment", "interview", "offer", "rejected", "withdrawn"
]
WorkMode = Literal["remote", "hybrid", "onsite"]
InterviewKind = Literal["phone", "technical", "system_design", "behavioral", "hr", "other"]
InterviewOutcome = Literal["pending", "passed", "failed", "cancelled"]
Company = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Role = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
Text120 = Annotated[str, StringConstraints(strip_whitespace=True, max_length=120)]
Text200 = Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)]
# Job adverts are often long.
JobDescription = Annotated[str, StringConstraints(strip_whitespace=True, max_length=20_000)]


class ApplicationCreate(RequestModel):
    company: Company
    role: Role
    status: ApplicationStatus = "saved"
    job_description: JobDescription = ""
    url: Link = ""
    location: Text120 = ""
    work_mode: WorkMode | None = None
    salary_range: ShortText = ""
    applied_on: date | None = None
    follow_up_on: date | None = None
    resume_version: ShortText = ""
    recruiter: Text120 = ""
    contact: Text200 = ""
    notes: LongText = ""


class ApplicationUpdate(ApplicationCreate):
    """Only the fields that are sent get changed."""

    company: Company = ""
    role: Role = ""


class InterviewCreate(RequestModel):
    round_name: Name
    kind: InterviewKind
    scheduled_at: AwareDatetime
    topics: LongText = ""
    questions: LongText = ""
    feedback: LongText = ""
    outcome: InterviewOutcome = "pending"


class InterviewUpdate(InterviewCreate):
    round_name: Name = ""
    kind: InterviewKind = "other"
    scheduled_at: AwareDatetime = datetime.min


class InterviewRead(ResponseModel):
    id: UUID
    round_name: str
    kind: InterviewKind
    scheduled_at: datetime
    topics: str
    questions: str
    feedback: str
    outcome: InterviewOutcome


class EventRead(ResponseModel):
    status: ApplicationStatus
    occurred_at: datetime


class ApplicationRead(ResponseModel):
    id: UUID
    company: str
    role: str
    status: ApplicationStatus
    location: str
    work_mode: WorkMode | None
    salary_range: str
    applied_on: date | None
    follow_up_on: date | None
    resume_version: str


class ApplicationDetail(ApplicationRead):
    job_description: str
    url: str
    recruiter: str
    contact: str
    notes: str
    events: list[EventRead]
    interviews: list[InterviewRead]


class ApplicationPage(ResponseModel):
    items: list[ApplicationRead]
    total: int


class ResumeResult(ResponseModel):
    version: str
    sent: int
    interviews: int


class ApplicationStats(ResponseModel):
    total: int
    sent: int
    sent_this_month: int
    # Percentages of the applications sent. Empty until there are enough to mean something.
    assessment_rate: int | None
    interview_rate: int | None
    offer_rate: int | None
    rejection_rate: int | None
    sent_needed_for_rates: int
    resumes: list[ResumeResult]


class AgendaItem(ResponseModel):
    """Something with a date in the job search."""

    kind: Literal["interview", "follow_up"]
    application_id: UUID
    company: str
    role: str
    round_name: str
    day: date
    at: datetime | None
