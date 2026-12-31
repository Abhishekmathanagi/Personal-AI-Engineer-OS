"""The weekly report. It is worked out from saved data each time, so it can't go out of date."""

from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.clock import today_for
from app.core.errors import AppError
from app.models import (
    ApplicationEvent,
    DailyReview,
    DsaProblem,
    Goal,
    Interview,
    JobApplication,
    Project,
    ProjectMilestone,
    ProjectTask,
    Skill,
    SkillEvidence,
    SkillLevelChange,
    User,
)
from app.schemas.report import (
    ApplicationMove,
    Blocker,
    ImprovedSkill,
    ProjectProgress,
    ReportInterview,
    SentApplication,
    WeeklyReport,
)
from app.services.analytics import Period, count_in
from app.services.common import local_day
from app.services.goals import completed_on
from app.services.priorities import suggest_priorities
from app.services.study import seconds_by_day, summarize

WEEK = timedelta(days=7)
# The first two stages aren't news: "saved" is only a bookmark, and sent ones have their own list.
QUIET_STAGES = ("saved", "applied")


def weekly_report(db: Session, user: User, day: date) -> WeeklyReport:
    """The report for the week (Monday to Sunday) that contains this day."""
    today = today_for(user)
    start = day - timedelta(days=day.weekday())
    if start > today:
        raise AppError("That week hasn't started yet.")
    week = Period(start, start + WEEK - timedelta(days=1))
    # Goals due later this week aren't late yet, so they don't count against anyone.
    so_far = Period(start, min(week.end, today))

    my_goals = Goal.user_id == user.id
    my_problems = DsaProblem.user_id == user.id
    due, practiced = Goal.due_date.expression, DsaProblem.practiced_on.expression
    return WeeklyReport(
        start=week.start,
        end=week.end,
        in_progress=week.end >= today,
        study=summarize(db, user, *week),
        previous_seconds=sum(item.seconds for item in seconds_by_day(db, user, *week.before)),
        goals_done=list(
            db.scalars(
                select(Goal.title)
                .where(my_goals, completed_on(user).between(*week))
                .order_by(Goal.completed_at)
            )
        ),
        goals_due=count_in(db, due, so_far, my_goals),
        goals_due_done=count_in(db, due, so_far, my_goals, Goal.completed_at.is_not(None)),
        problems_tried=count_in(db, practiced, week, my_problems),
        problems_solved=count_in(db, practiced, week, my_problems, DsaProblem.solved.is_(True)),
        skills=_improved_skills(db, user, week),
        evidence=[
            f"{title} ({skill})"
            for title, skill in db.execute(
                select(SkillEvidence.title, Skill.name)
                .join(Skill, Skill.id == SkillEvidence.skill_id)
                .where(Skill.user_id == user.id, SkillEvidence.happened_on.between(*week))
                .order_by(SkillEvidence.happened_on, SkillEvidence.created_at)
            )
        ],
        projects=_projects(db, user, week),
        applications=[
            SentApplication.model_validate(item)
            for item in db.scalars(
                select(JobApplication)
                .where(JobApplication.user_id == user.id, JobApplication.applied_on.between(*week))
                .order_by(JobApplication.applied_on, JobApplication.company)
            )
        ],
        moves=[
            ApplicationMove(company=company, status=status)
            for company, status in db.execute(
                select(JobApplication.company, ApplicationEvent.status)
                .join(JobApplication, JobApplication.id == ApplicationEvent.application_id)
                .where(
                    JobApplication.user_id == user.id,
                    ApplicationEvent.status.not_in(QUIET_STAGES),
                    local_day(user, ApplicationEvent.occurred_at).between(*week),
                )
                .order_by(ApplicationEvent.occurred_at)
            )
        ],
        interviews=[
            ReportInterview(
                company=interview.application.company,
                round_name=interview.round_name,
                scheduled_at=interview.scheduled_at,
                outcome=interview.outcome,
            )
            for interview in db.scalars(
                select(Interview)
                .join(Interview.application)
                .where(
                    JobApplication.user_id == user.id,
                    local_day(user, Interview.scheduled_at).between(*week),
                )
                .order_by(Interview.scheduled_at)
            )
        ],
        blockers=[
            Blocker(date=review.review_date, text=review.blocker)
            for review in db.scalars(
                select(DailyReview)
                .where(
                    DailyReview.user_id == user.id,
                    DailyReview.blocker != "",
                    DailyReview.review_date.between(*week),
                )
                .order_by(DailyReview.review_date)
            )
        ],
        priorities=suggest_priorities(db, user) if week.end >= today - WEEK else [],
    )


def _improved_skills(db: Session, user: User, week: Period) -> list[ImprovedSkill]:
    """Skills that ended the week higher than they started it."""
    rows = db.execute(
        select(Skill.id, Skill.name, SkillLevelChange.from_level, SkillLevelChange.to_level)
        .join(Skill, Skill.id == SkillLevelChange.skill_id)
        .where(
            Skill.user_id == user.id,
            local_day(user, SkillLevelChange.changed_at).between(*week),
        )
        .order_by(SkillLevelChange.changed_at)
    )
    skills: dict[object, ImprovedSkill] = {}
    for skill_id, name, from_level, to_level in rows:
        if skill_id in skills:
            skills[skill_id].to_level = to_level
        else:
            skills[skill_id] = ImprovedSkill(
                id=skill_id, name=name, from_level=from_level, to_level=to_level
            )
    return [skill for skill in skills.values() if skill.to_level > skill.from_level]


def _projects(db: Session, user: User, week: Period) -> list[ProjectProgress]:
    """Projects where something was finished that week."""
    finished: list[ProjectProgress] = []
    projects = db.scalars(
        select(Project).where(Project.user_id == user.id).order_by(Project.priority.desc())
    ).all()
    tasks = _titles(db, user, week, ProjectTask)
    milestones = _titles(db, user, week, ProjectMilestone)
    for project in projects:
        completed = project.completed_on is not None and (
            week.start <= project.completed_on <= week.end
        )
        if completed or project.id in tasks or project.id in milestones:
            finished.append(
                ProjectProgress(
                    id=project.id,
                    name=project.name,
                    completed=completed,
                    tasks=tasks.get(project.id, []),
                    milestones=milestones.get(project.id, []),
                )
            )
    return finished


def _titles(
    db: Session, user: User, week: Period, model: type[ProjectTask] | type[ProjectMilestone]
) -> dict[object, list[str]]:
    """Titles finished that week, by project."""
    titles: dict[object, list[str]] = {}
    rows = db.execute(
        select(model.project_id, model.title)
        .join(Project, Project.id == model.project_id)
        .where(Project.user_id == user.id, local_day(user, model.completed_at).between(*week))
        .order_by(model.completed_at)
    )
    for project_id, title in rows:
        titles.setdefault(project_id, []).append(title)
    return titles
