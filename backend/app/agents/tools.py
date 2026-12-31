"""What the assistant can do. Every tool belongs to one signed-in user, and none of them can write.

The model never sees or chooses a user ID. Contact details, private notes, links and full job
adverts are left out, because answers don't need them.
"""

import json
from collections.abc import Callable
from datetime import timedelta
from typing import Annotated, Any

from langchain_core.tools import BaseTool, StructuredTool, tool
from pydantic import Field
from sqlalchemy.orm import Session

from app.core.clock import today_for
from app.core.errors import AppError
from app.models import AssistantSuggestion, Skill, User
from app.schemas.assistant import GoalSuggestion, ProjectSuggestion, Source
from app.schemas.study import DaySeconds, TopicSeconds
from app.services.analytics import build_analytics
from app.services.applications import agenda, application_stats, list_applications
from app.services.dashboard import build_dashboard
from app.services.goals import list_goals
from app.services.priorities import suggest_priorities
from app.services.projects import list_projects
from app.services.reports import weekly_report
from app.services.skills import LEVEL_NAMES, list_skills
from app.services.study import seconds_by_day
from app.services.subjects import list_subjects

MAX_SUGGESTIONS = 3
MAX_ITEMS = 40
MAX_TEXT = 300
PRIORITIES = {1: "low", 2: "medium", 3: "high"}

# Shown to the user while the assistant works, and saved with the answer.
SOURCES: dict[str, Source] = {
    "read_today": "today",
    "read_week": "week",
    "read_progress": "progress",
    "read_skills": "skills",
    "read_projects": "projects",
    "read_job_search": "applications",
}


def build_tools(db: Session, user: User, suggestions: list[AssistantSuggestion]) -> list[BaseTool]:
    """Tools for this user only. Suggestions are collected in the list, not saved."""
    today = today_for(user)

    @tool
    def read_today() -> str:
        """Today's plan: goals that are due or late, study time today and the daily target, the
        streak, deadlines, interviews, follow-ups and the app's own list of priorities."""
        board = build_dashboard(db, user)
        month_ago = today - timedelta(days=28)
        recent = seconds_by_day(db, user, month_ago, today - timedelta(days=1))
        goals = list_goals(db, user, view="today", start=None, end=None, limit=MAX_ITEMS, offset=0)
        return _json(
            studied_today=_time(board.study_seconds_today),
            daily_study_target=_time(user.daily_study_minutes * 60)
            if user.daily_study_minutes
            else "not set",
            average_study_per_day_last_28_days=_time(sum(day.seconds for day in recent) // 28),
            streak_days=board.current_streak,
            goals_for_today=[
                {
                    "title": goal.title,
                    "category": goal.category,
                    "priority": PRIORITIES[goal.priority],
                    "estimated_minutes": goal.estimated_minutes,
                    "due": goal.due_date,
                    "late": goal.due_date < today and goal.completed_at is None,
                    "done": goal.completed_at is not None,
                }
                for goal in goals
            ],
            coming_goals=[{"title": g.title, "due": g.due_date} for g in board.upcoming],
            job_search_dates=[
                {
                    "kind": item.kind,
                    "company": item.company,
                    "round": item.round_name,
                    "date": item.day,
                }
                for item in agenda(db, user)
            ],
            priorities=[
                {"title": item.title, "reason": item.reason}
                for item in suggest_priorities(db, user)
            ],
        )

    @tool
    def read_week(
        weeks_ago: Annotated[int, Field(ge=0, le=26, description="0 is the current week")] = 0,
    ) -> str:
        """The report for one week, Monday to Sunday: study time, goals, problems, skills,
        projects, applications, interviews and blockers."""
        report = weekly_report(db, user, today - timedelta(weeks=weeks_ago))
        return _json(
            start=report.start,
            end=report.end,
            still_in_progress=report.in_progress,
            study_time=_time(report.study.total_seconds),
            study_time_in_the_whole_week_before=_time(report.previous_seconds),
            days_studied=report.study.active_days,
            study_by_subject=_by_subject(db, user, report.study.days),
            top_topics=_topics(report.study.top_topics),
            goals_due=report.goals_due,
            goals_due_and_done=report.goals_due_done,
            finished_goals=report.goals_done[:MAX_ITEMS],
            problems_tried=report.problems_tried,
            problems_solved=report.problems_solved,
            skills_improved=[
                f"{s.name}: {LEVEL_NAMES[s.from_level]} to {LEVEL_NAMES[s.to_level]}"
                for s in report.skills
            ],
            new_evidence=report.evidence[:MAX_ITEMS],
            projects=[
                {
                    "name": p.name,
                    "completed": p.completed,
                    "tasks_finished": p.tasks[:MAX_ITEMS],
                    "milestones_reached": p.milestones[:MAX_ITEMS],
                }
                for p in report.projects
            ],
            applications_sent=[f"{a.company}, {a.role}" for a in report.applications[:MAX_ITEMS]],
            application_changes=[f"{m.company}: {m.status}" for m in report.moves[:MAX_ITEMS]],
            interviews=[
                f"{i.round_name} at {i.company}: {i.outcome}" for i in report.interviews[:MAX_ITEMS]
            ],
            blockers=[{"date": b.date, "text": _short(b.text)} for b in report.blockers],
        )

    @tool
    def read_progress(
        days: Annotated[int, Field(ge=7, le=365, description="How many days to look back")] = 30,
    ) -> str:
        """Totals for a longer period, each next to the period of the same length before it: study
        time by subject, coding problems by difficulty and topic, project work and job search."""
        data = build_analytics(db, user, today - timedelta(days=days - 1), today)
        dsa, learning, jobs = data.dsa, data.learning, data.jobs
        return _json(
            days=days,
            study_time=_time(learning.seconds.current),
            study_time_before=_time(learning.seconds.previous),
            days_studied=learning.active_days,
            study_by_subject=_by_subject(db, user, learning.days),
            top_topics=_topics(learning.top_topics),
            goals_due=learning.goals_due,
            goals_due_and_done=learning.goals_due_done,
            problems_tried=dsa.tried,
            problems_solved=dsa.solved.current,
            problems_solved_before=dsa.solved.previous,
            problem_accuracy_percent=dsa.accuracy
            if dsa.accuracy is not None
            else f"hidden until {dsa.tried_needed_for_accuracy} problems are tried",
            problems_by_difficulty=[d.model_dump() for d in dsa.difficulties],
            problems_by_topic=[t.model_dump() for t in dsa.topics],
            project_tasks_finished=data.projects.tasks_done.current,
            project_tasks_finished_before=data.projects.tasks_done.previous,
            applications_sent=jobs.sent.current,
            applications_sent_before=jobs.sent.previous,
            interviews_reached=jobs.interviews,
            offers=jobs.offers,
        )

    @tool
    def read_skills() -> str:
        """Every skill: level, target, practical evidence, last practice and planned next step."""
        skills = list_skills(db, user.id)
        return _json(
            levels=LEVEL_NAMES,
            total=len(skills),
            skills=[_skill(skill) for skill in skills[:MAX_ITEMS]],
        )

    @tool
    def read_projects() -> str:
        """Every project: what it is, status, technologies, deadline, finished and open tasks, and
        whether it has a repository, a live link and documentation."""
        projects = list_projects(db, user.id)
        return _json(
            total=len(projects),
            projects=[
                {
                    "name": project.name,
                    "about": _short(project.description),
                    "category": project.category,
                    "status": project.status,
                    "technologies": project.tech_stack,
                    "deadline": project.deadline,
                    "completed_on": project.completed_on,
                    "tasks_done": project.tasks_done,
                    "tasks_total": project.tasks_total,
                    "open_tasks": [t.title for t in project.tasks if not t.completed_at][:5],
                    "has_repository": bool(project.github_url),
                    "is_live": bool(project.live_url),
                    "has_documentation": bool(project.docs_url),
                }
                for project in projects[:MAX_ITEMS]
            ],
        )

    @tool
    def read_job_search() -> str:
        """Job applications: company, role, stage and dates, plus how many led to an interview."""
        stats = application_stats(db, user)
        page = list_applications(
            db, user.id, status=None, work_mode=None, search="", limit=MAX_ITEMS, offset=0
        )
        return _json(
            total=stats.total,
            sent=stats.sent,
            sent_this_month=stats.sent_this_month,
            interview_rate_percent=stats.interview_rate
            if stats.interview_rate is not None
            else f"hidden until {stats.sent_needed_for_rates} applications are sent",
            applications=[
                {
                    "company": item.company,
                    "role": item.role,
                    "stage": item.status,
                    "sent_on": item.applied_on,
                    "follow_up_on": item.follow_up_on,
                }
                for item in page.items
            ],
        )

    def suggest_goal(**values: Any) -> str:
        goal = GoalSuggestion(**values)
        if goal.due_date < today:
            raise AppError(f"The due date is in the past. Today is {today}.")
        return _suggest("goal", goal)

    def suggest_project(**values: Any) -> str:
        return _suggest("project", ProjectSuggestion(**values))

    def _suggest(kind: str, item: GoalSuggestion | ProjectSuggestion) -> str:
        if len(suggestions) >= MAX_SUGGESTIONS:
            raise AppError(f"There are {MAX_SUGGESTIONS} suggestions already. Don't add more.")
        suggestions.append(
            AssistantSuggestion(user_id=user.id, kind=kind, data=item.model_dump(mode="json"))
        )
        return "The person will see this with an Add button. Nothing has been added yet."

    return [
        read_today,
        read_week,
        read_progress,
        read_skills,
        read_projects,
        read_job_search,
        _tool(suggest_goal, "Suggest one goal. The person decides if it is added.", GoalSuggestion),
        _tool(
            suggest_project,
            "Suggest one project to build. The person decides if it is added.",
            ProjectSuggestion,
        ),
    ]


def _tool(
    function: Callable[..., str],
    description: str,
    arguments: type[GoalSuggestion] | type[ProjectSuggestion],
) -> BaseTool:
    return StructuredTool.from_function(function, description=description, args_schema=arguments)


def _skill(skill: Skill) -> dict[str, Any]:
    return {
        "name": skill.name,
        "category": skill.category,
        "level": skill.level,
        "target": skill.target_level,
        "evidence": [f"{item.kind}: {item.title}" for item in skill.evidence[:5]],
        "last_practiced": skill.last_practiced_on,
        "next_step": skill.next_step,
    }


def _topics(topics: list[TopicSeconds]) -> list[dict[str, str]]:
    return [{"topic": item.topic, "time": _time(item.seconds)} for item in topics]


def _by_subject(db: Session, user: User, days: list[DaySeconds]) -> dict[str, str]:
    names = {subject.id: subject.name for subject in list_subjects(db, user.id)}
    totals: dict[str, int] = {}
    for day in days:
        name = names.get(day.subject_id, "Other")
        totals[name] = totals.get(name, 0) + day.seconds
    return {name: _time(seconds) for name, seconds in totals.items()}


def _time(seconds: int) -> str:
    """Ready to quote, so the model doesn't have to do the maths. Zero is "0m"."""
    hours, minutes = divmod(seconds // 60, 60)
    return f"{hours}h {minutes}m" if hours else f"{minutes}m"


def _short(text: str) -> str:
    return text if len(text) <= MAX_TEXT else text[:MAX_TEXT].rstrip() + "…"


def _json(**values: Any) -> str:
    return json.dumps(values, default=str, ensure_ascii=False)
