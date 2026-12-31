from datetime import date, timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.services.dashboard import calculate_streaks
from tests.conftest import Clock, Headers
from tests.test_goals import add_goal
from tests.test_study import add_session

TODAY = date(2026, 3, 11)


@pytest.mark.parametrize(
    ("days_ago", "expected"),
    [
        ([], (0, 0)),
        ([0], (1, 1)),
        ([1, 2], (2, 2)),  # nothing yet today, but the streak isn't broken
        ([2, 3, 4], (0, 3)),
        ([0, 1, 3, 4, 5], (2, 3)),
        ([0, 0, 1], (2, 2)),
    ],
)
def test_streaks(days_ago: list[int], expected: tuple[int, int]) -> None:
    assert calculate_streaks([TODAY - timedelta(days=n) for n in days_ago], TODAY) == expected


def test_a_new_user_sees_zeros(client: TestClient, me: Headers, clock: Clock) -> None:
    dashboard = client.get("/api/dashboard", headers=me).json()
    assert dashboard["today"] == "2026-03-11"
    assert (dashboard["study_seconds_today"], dashboard["current_streak"]) == (0, 0)
    assert dashboard["activity"] == dashboard["recent"] == dashboard["upcoming"] == []


def test_dashboard_adds_everything_up(
    client: TestClient, me: Headers, sign_in: Any, clock: Clock
) -> None:
    add_session(client, me, "2026-03-11T00:20:00+05:30", 40)  # today
    add_session(client, me, "2026-03-10T12:00:00+05:30", 60)  # yesterday
    add_session(client, me, "2026-03-04T12:00:00+05:30", 30)  # the week before
    done = add_goal(client, me, "done", "2026-03-11")
    client.patch(f"/api/goals/{done}", headers=me, json={"completed": True})
    add_goal(client, me, "overdue", "2026-03-01")
    add_goal(client, me, "later", "2026-03-15")
    add_session(client, sign_in(), "2026-03-10T12:00:00+05:30", 600)  # someone else

    data = client.get("/api/dashboard", headers=me).json()
    minutes = {key: value // 60 for key, value in data.items() if key.startswith("study_seconds")}
    assert minutes == {
        "study_seconds_today": 40,
        "study_seconds_yesterday": 60,
        "study_seconds_week": 100,
        "study_seconds_previous_week": 30,
    }
    assert (data["goals_done_today"], data["goals_total_today"]) == (1, 2)
    assert (data["current_streak"], data["longest_streak"]) == (2, 2)
    assert data["activity"][-1] == {
        "date": "2026-03-11",
        "study_seconds": 2400,
        "goals_completed": 1,
    }
    assert [goal["title"] for goal in data["upcoming"]] == ["later"]
    assert {item["kind"] for item in data["recent"]} == {"study", "goal"}
    assert len(data["recent"]) == 4
