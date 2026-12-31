from typing import Any

import pytest
from fastapi.testclient import TestClient

from tests.conftest import Clock, Headers
from tests.test_applications import add_application, move
from tests.test_goals import add_goal
from tests.test_problems import add_problem
from tests.test_projects import add_project
from tests.test_skills import add_evidence, add_skill
from tests.test_study import add_session


def finish_goal(client: TestClient, headers: Headers, title: str, due: str) -> None:
    goal = add_goal(client, headers, title, due)
    client.patch(f"/api/goals/{goal}", headers=headers, json={"completed": True})


def finish_task(client: TestClient, headers: Headers, project: str, title: str) -> None:
    body = {"title": title, "status": "done"}
    client.post(f"/api/projects/{project}/tasks", headers=headers, json=body)


def analytics(client: TestClient, headers: Headers, start: str, end: str) -> dict[str, Any]:
    url = f"/api/analytics?start={start}&end={end}"
    response = client.get(url, headers=headers)
    assert response.status_code == 200, response.text
    return response.json()


def test_analytics_count_the_period_and_the_one_before(
    client: TestClient, me: Headers, clock: Clock
) -> None:
    add_session(client, me, "2026-03-11T00:20:00+05:30", 40)
    add_session(client, me, "2026-03-05T00:10:00+05:30", 20)  # the first day
    add_session(client, me, "2026-03-04T23:30:00+05:30", 90)  # just before it
    add_session(client, me, "2026-02-25T12:00:00+05:30", 500)  # before both periods
    finish_goal(client, me, "done", "2026-03-11")
    add_goal(client, me, "missed", "2026-03-10")
    add_goal(client, me, "not due yet", "2026-03-20")
    finish_task(client, me, add_project(client, me), "Chunk the text")
    add_project(client, me, "Shipped", status="completed")
    job = add_application(client, me, status="applied")
    move(client, me, job, "interview")
    add_application(client, me, "Older", status="applied", applied_on="2026-03-01")
    add_application(client, me, "Only saved")

    data = analytics(client, me, "2026-03-05", "2026-03-11")
    assert data["days"] == 7
    learning = data["learning"]
    assert learning["seconds"] == {"current": 60 * 60, "previous": 90 * 60}
    assert (learning["active_days"], learning["goals_due"], learning["goals_due_done"]) == (2, 2, 1)
    projects = data["projects"]
    assert projects["tasks_done"] == {"current": 1, "previous": 0}
    assert projects["tasks_by_day"] == [{"date": "2026-03-11", "count": 1}]
    assert [item["name"] for item in projects["completed"]] == ["Shipped"]
    jobs = data["jobs"]
    assert jobs["sent"] == {"current": 1, "previous": 1}
    assert (jobs["interviews"], jobs["offers"], jobs["rejections"]) == (1, 0, 0)


def test_dsa_accuracy_waits_for_enough_problems(
    client: TestClient, me: Headers, clock: Clock
) -> None:
    for number in range(3):
        add_problem(client, me, f"easy {number}")
    add_problem(client, me, "hard", difficulty="hard", topic="Graphs", solved=False, attempts=4)
    add_problem(client, me, "last month", practiced_on="2026-02-20")
    dsa = analytics(client, me, "2026-03-01", "2026-03-11")["dsa"]
    assert (dsa["tried"], dsa["solved"]["current"], dsa["accuracy"]) == (4, 3, None)
    assert dsa["solved"]["previous"] == 1
    assert dsa["difficulties"] == [
        {"difficulty": "easy", "tried": 3, "solved": 3},
        {"difficulty": "medium", "tried": 0, "solved": 0},
        {"difficulty": "hard", "tried": 1, "solved": 0},
    ]
    assert dsa["topics"][0] == {"topic": "Arrays", "tried": 3, "solved": 3}

    add_problem(client, me, "medium", difficulty="medium", attempts=1)
    dsa = analytics(client, me, "2026-03-01", "2026-03-11")["dsa"]
    assert (dsa["attempts"], dsa["accuracy"]) == (8, 50)  # 4 solved in 8 attempts


@pytest.mark.parametrize(
    "query",
    ["start=2026-03-11&end=2026-03-01", "end=2026-03-12", "start=2020-01-01&end=2026-03-01"],
)
def test_impossible_periods_are_explained(
    client: TestClient, me: Headers, clock: Clock, query: str
) -> None:
    assert client.get(f"/api/analytics?{query}", headers=me).status_code == 400


def test_weekly_report(client: TestClient, me: Headers, clock: Clock) -> None:
    # Wednesday 11 March, so the week is Monday 9 to Sunday 15 March.
    add_session(client, me, "2026-03-09T00:10:00+05:30", 30)
    add_session(client, me, "2026-03-08T23:00:00+05:30", 45)  # Sunday, the week before
    finish_goal(client, me, "Finish chapter 3", "2026-03-10")
    add_goal(client, me, "due on Friday", "2026-03-13")
    add_problem(client, me)
    skill = add_skill(client, me)
    add_evidence(client, me, skill, "feature")
    for level in (2, 3):
        client.patch(f"/api/skills/{skill}", headers=me, json={"level": level})
    project = add_project(client, me)
    finish_task(client, me, project, "Add retries")
    add_project(client, me, "Untouched")
    move(client, me, add_application(client, me, status="applied"), "assessment")
    review = {"accomplished": "", "missed": "", "learned": "", "improve": ""}
    client.put("/api/reviews/2026-03-10", headers=me, json={**review, "blocker": "Slow laptop"})

    report = client.get("/api/reports/weekly", headers=me).json()
    assert (report["start"], report["end"]) == ("2026-03-09", "2026-03-15")
    assert report["in_progress"] is True
    assert (report["study"]["total_seconds"], report["previous_seconds"]) == (30 * 60, 45 * 60)
    assert report["goals_done"] == ["Finish chapter 3"]
    assert (report["goals_due"], report["goals_due_done"]) == (1, 1)  # Friday isn't late yet
    assert (report["problems_tried"], report["problems_solved"]) == (1, 1)
    # Two steps in one week are one improvement.
    improved = [(item["from_level"], item["to_level"]) for item in report["skills"]]
    assert improved == [(1, 3)]
    assert [(item["name"], item["tasks"]) for item in report["projects"]] == [
        ("RAG", ["Add retries"])
    ]
    assert [item["company"] for item in report["applications"]] == ["Acme"]
    assert report["moves"] == [{"company": "Acme", "status": "assessment"}]
    assert report["blockers"] == [{"date": "2026-03-10", "text": "Slow laptop"}]

    last = client.get("/api/reports/weekly?day=2026-03-04", headers=me).json()
    assert (last["start"], last["in_progress"]) == ("2026-03-02", False)
    assert last["study"]["total_seconds"] == 45 * 60
    assert client.get("/api/reports/weekly?day=2026-03-16", headers=me).status_code == 400


def test_priorities_say_why(client: TestClient, me: Headers, clock: Clock) -> None:
    add_goal(client, me, "Read the paper", "2026-03-08")
    add_goal(client, me, "Not late", "2026-03-11")
    add_project(client, me, "Late project", status="in_progress", deadline="2026-03-10")
    add_project(client, me, "Far away", status="in_progress", deadline="2026-06-01")
    job = add_application(client, me, status="applied", follow_up_on="2026-03-12")
    interview = {
        "round_name": "Technical",
        "kind": "technical",
        "scheduled_at": "2026-03-13T10:00:00+05:30",
    }
    client.post(f"/api/applications/{job}/interviews", headers=me, json=interview)
    add_skill(client, me)
    add_session(client, me, "2026-03-03T12:00:00+05:30", 120)

    priorities = client.get("/api/reports/weekly", headers=me).json()["priorities"]
    assert [(item["title"], item["reason"]) for item in priorities[:4]] == [
        ("Prepare for Technical at Acme", "The interview is in 2 days."),
        ("Read the paper", "This goal was due 3 days ago."),
        ("Move Late project forward", "The deadline was yesterday, with 0 of 0 tasks done."),
        ("Follow up with Acme", "The follow-up date is tomorrow."),
    ]
    assert "You haven't practiced it yet." in priorities[4]["reason"]
    assert priorities[5]["reason"] == (
        "You studied 0.0 hours in the last 7 days, and 2.0 in the 7 before."
    )
    # Advice about today doesn't belong in an old report.
    old = client.get("/api/reports/weekly?day=2026-02-20", headers=me).json()
    assert old["priorities"] == []


def test_insights_are_private(client: TestClient, me: Headers, sign_in: Any, clock: Clock) -> None:
    add_session(client, me, "2026-03-10T12:00:00+05:30", 60)
    add_problem(client, me)
    finish_task(client, me, add_project(client, me), "secret task")
    finish_goal(client, me, "secret goal", "2026-03-10")
    move(client, me, add_application(client, me, "secret company", status="applied"), "offer")
    stranger = sign_in()
    client.patch("/api/me", headers=stranger, json={"timezone": "Asia/Kolkata"})
    report = client.get("/api/reports/weekly", headers=stranger)
    data = analytics(client, stranger, "2026-03-01", "2026-03-11")
    assert "secret" not in report.text
    assert report.json()["study"]["total_seconds"] == data["learning"]["seconds"]["current"] == 0
    assert data["dsa"]["tried"] == data["projects"]["tasks_done"]["current"] == 0
    assert data["jobs"]["offers"] == data["jobs"]["sent"]["current"] == 0
