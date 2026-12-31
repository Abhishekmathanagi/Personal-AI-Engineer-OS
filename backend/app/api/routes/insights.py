from datetime import date, timedelta

from fastapi import APIRouter

from app.api.deps import CurrentUser, DbSession
from app.core.clock import today_for
from app.schemas.analytics import Analytics
from app.schemas.report import WeeklyReport
from app.services.analytics import build_analytics
from app.services.reports import weekly_report

router = APIRouter(tags=["insights"])


@router.get("/analytics")
def read_analytics(
    user: CurrentUser, db: DbSession, start: date | None = None, end: date | None = None
) -> Analytics:
    """The last 30 days, unless other dates are given."""
    last_day = end or today_for(user)
    return build_analytics(db, user, start or last_day - timedelta(days=29), last_day)


@router.get("/reports/weekly")
def read_weekly_report(user: CurrentUser, db: DbSession, day: date | None = None) -> WeeklyReport:
    """The week that contains this day, or the current week."""
    return weekly_report(db, user, day or today_for(user))
