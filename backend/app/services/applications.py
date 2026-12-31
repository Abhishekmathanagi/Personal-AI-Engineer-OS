from datetime import timedelta
from uuid import UUID
from zoneinfo import ZoneInfo

from sqlalchemy import ColumnElement, func, or_, select
from sqlalchemy.orm import Session

from app.core import clock
from app.core.clock import timezone_of, today_for
from app.core.errors import NotFoundError
from app.models import ApplicationEvent, Interview, JobApplication, User
from app.schemas.application import (
    AgendaItem,
    ApplicationCreate,
    ApplicationPage,
    ApplicationRead,
    ApplicationStats,
    ApplicationStatus,
    ApplicationUpdate,
    InterviewCreate,
    InterviewUpdate,
    ResumeResult,
    WorkMode,
)
from app.services.common import refuse_future

# Companies hold assessments and interviews in either order, so those two share a stage.
STAGE = {
    "saved": 0,
    "applied": 1,
    "assessment": 2,
    "interview": 2,
    "offer": 3,
    "rejected": 4,
    "withdrawn": 4,
}
NOT_NECESSARILY_SENT = {"saved", "withdrawn"}
CLOSED = {"rejected", "withdrawn"}
# With fewer applications than this, one reply would swing a percentage too much.
SENT_NEEDED_FOR_RATES = 5
AGENDA_DAYS = 14
AGENDA_ITEMS = 20


def list_applications(
    db: Session,
    user_id: UUID,
    *,
    status: ApplicationStatus | None,
    work_mode: WorkMode | None,
    search: str,
    limit: int,
    offset: int,
) -> ApplicationPage:
    filters: list[ColumnElement[bool]] = [JobApplication.user_id == user_id]
    if status:
        filters.append(JobApplication.status == status)
    if work_mode:
        filters.append(JobApplication.work_mode == work_mode)
    if search:
        fields = (JobApplication.company, JobApplication.role, JobApplication.location)
        filters.append(or_(*(field.icontains(search, autoescape=True) for field in fields)))
    items = db.scalars(
        select(JobApplication)
        .where(*filters)
        .order_by(JobApplication.updated_at.desc(), JobApplication.id)
        .limit(limit)
        .offset(offset)
    )
    total = db.scalar(select(func.count()).select_from(JobApplication).where(*filters))
    return ApplicationPage(
        items=[ApplicationRead.model_validate(item) for item in items], total=total or 0
    )


def get_application(
    db: Session, user_id: UUID, application_id: UUID, *, lock: bool = False
) -> JobApplication:
    """Lock it when the status can change, so two quick clicks can't record a stage twice."""
    query = select(JobApplication).where(
        JobApplication.id == application_id, JobApplication.user_id == user_id
    )
    application = db.scalar(query.with_for_update() if lock else query)
    if application is None:
        raise NotFoundError("That application doesn't exist.")
    return application


def create_application(db: Session, user: User, data: ApplicationCreate) -> JobApplication:
    refuse_future(user, data.applied_on)
    application = JobApplication(user_id=user.id, **data.model_dump())
    _record_stage(application, user)
    db.add(application)
    db.commit()
    return application


def update_application(
    db: Session, user: User, application_id: UUID, data: ApplicationUpdate
) -> JobApplication:
    application = get_application(db, user.id, application_id, lock=True)
    changes = data.model_dump(exclude_unset=True)
    refuse_future(user, changes.get("applied_on"))
    for field, value in changes.items():
        setattr(application, field, value)
    _record_stage(application, user)
    db.commit()
    return application


def _record_stage(application: JobApplication, user: User) -> None:
    """Keep the history and the applied date in line with the current status.

    Moving back to an earlier stage is a correction, so later stages leave the history.
    Without that, one wrong drag to "Offer" would count as an offer forever.
    """
    status = application.status
    for event in list(application.events):
        if STAGE[event.status] > STAGE[status]:
            application.events.remove(event)
    if status not in {event.status for event in application.events}:
        application.events.append(ApplicationEvent(status=status, occurred_at=clock.now()))

    if status == "saved":
        application.applied_on = None
    elif status not in NOT_NECESSARILY_SENT and application.applied_on is None:
        application.applied_on = today_for(user)


def delete_application(db: Session, user_id: UUID, application_id: UUID) -> None:
    db.delete(get_application(db, user_id, application_id))
    db.commit()


def add_interview(
    db: Session, user: User, application_id: UUID, data: InterviewCreate
) -> JobApplication:
    application = get_application(db, user.id, application_id, lock=True)
    application.interviews.append(Interview(**data.model_dump()))
    if STAGE[application.status] <= STAGE["interview"]:
        application.status = "interview"
        _record_stage(application, user)
    return _save(db, application)


def update_interview(
    db: Session, user_id: UUID, application_id: UUID, interview_id: UUID, data: InterviewUpdate
) -> JobApplication:
    application = get_application(db, user_id, application_id)
    interview = _find_interview(application, interview_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(interview, field, value)
    return _save(db, application)


def delete_interview(
    db: Session, user_id: UUID, application_id: UUID, interview_id: UUID
) -> JobApplication:
    application = get_application(db, user_id, application_id)
    application.interviews.remove(_find_interview(application, interview_id))
    return _save(db, application)


def _find_interview(application: JobApplication, interview_id: UUID) -> Interview:
    for interview in application.interviews:
        if interview.id == interview_id:
            return interview
    raise NotFoundError("That interview doesn't exist.")


def _save(db: Session, application: JobApplication) -> JobApplication:
    application.updated_at = clock.now()
    db.commit()
    db.refresh(application)  # puts interviews back in date order
    return application


def application_stats(db: Session, user: User) -> ApplicationStats:
    sent = JobApplication.applied_on.is_not(None)
    month_start = today_for(user).replace(day=1)

    def reached(*statuses: ApplicationStatus) -> ColumnElement[bool]:
        return (
            select(ApplicationEvent.id)
            .where(
                ApplicationEvent.application_id == JobApplication.id,
                ApplicationEvent.status.in_(statuses),
            )
            .exists()
        )

    interviewed = reached("interview", "offer")
    row = db.execute(
        select(
            func.count().label("total"),
            func.count().filter(sent).label("sent"),
            func.count().filter(JobApplication.applied_on >= month_start).label("this_month"),
            func.count().filter(sent, reached("assessment")).label("assessments"),
            func.count().filter(sent, interviewed).label("interviews"),
            func.count().filter(sent, reached("offer")).label("offers"),
            func.count().filter(sent, reached("rejected")).label("rejections"),
        ).where(JobApplication.user_id == user.id)
    ).one()
    resumes = db.execute(
        select(
            JobApplication.resume_version,
            func.count(),
            func.count().filter(interviewed),
        )
        .where(JobApplication.user_id == user.id, sent, JobApplication.resume_version != "")
        .group_by(JobApplication.resume_version)
        .order_by(func.count().desc(), JobApplication.resume_version)
    )

    def rate(part: int) -> int | None:
        return round(100 * part / row.sent) if row.sent >= SENT_NEEDED_FOR_RATES else None

    return ApplicationStats(
        total=row.total,
        sent=row.sent,
        sent_this_month=row.this_month,
        assessment_rate=rate(row.assessments),
        interview_rate=rate(row.interviews),
        offer_rate=rate(row.offers),
        rejection_rate=rate(row.rejections),
        sent_needed_for_rates=SENT_NEEDED_FOR_RATES,
        resumes=[
            ResumeResult(version=version, sent=count, interviews=interviews)
            for version, count, interviews in resumes
        ],
    )


def agenda(db: Session, user: User) -> list[AgendaItem]:
    """Interviews ahead, and follow-ups that are due soon or late."""
    last_day = today_for(user) + timedelta(days=AGENDA_DAYS)
    is_open = JobApplication.status.not_in(CLOSED)
    interviews = db.scalars(
        select(Interview)
        .join(Interview.application)
        .where(
            JobApplication.user_id == user.id,
            is_open,
            Interview.outcome == "pending",
            Interview.scheduled_at >= clock.now(),
        )
        .order_by(Interview.scheduled_at)
        .limit(AGENDA_ITEMS)
    )
    follow_ups = db.scalars(
        select(JobApplication)
        .where(JobApplication.user_id == user.id, is_open, JobApplication.follow_up_on <= last_day)
        .order_by(JobApplication.follow_up_on)
        .limit(AGENDA_ITEMS)
    )
    timezone = ZoneInfo(timezone_of(user))
    items = [
        AgendaItem(
            kind="interview",
            application_id=interview.application_id,
            company=interview.application.company,
            role=interview.application.role,
            round_name=interview.round_name,
            day=interview.scheduled_at.astimezone(timezone).date(),
            at=interview.scheduled_at,
        )
        for interview in interviews
    ]
    items += [
        AgendaItem(
            kind="follow_up",
            application_id=application.id,
            company=application.company,
            role=application.role,
            round_name="",
            day=application.follow_up_on,
            at=None,
        )
        for application in follow_ups
        if application.follow_up_on
    ]
    return sorted(items, key=lambda item: item.day)[:AGENDA_ITEMS]
