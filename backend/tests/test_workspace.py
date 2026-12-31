"""Notifications, search, data export and deletion."""

from typing import Any

import pytest
from fastapi.testclient import TestClient
from langchain_core.messages import AIMessage
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Base, User
from tests.conftest import Clock, Headers
from tests.fake_model import FakeModel, use
from tests.test_applications import add_application
from tests.test_assistant import GOAL, ask
from tests.test_goals import add_goal
from tests.test_problems import add_problem
from tests.test_projects import add_project
from tests.test_skills import add_evidence, add_skill
from tests.test_study import add_session


def notifications(client: TestClient, headers: Headers) -> list[dict[str, Any]]:
    return client.get("/api/notifications", headers=headers).json()


def add_interview(client: TestClient, headers: Headers, job: str, at: str) -> None:
    body = {"round_name": "Technical", "kind": "technical", "scheduled_at": at}
    client.post(f"/api/applications/{job}/interviews", headers=headers, json=body)


def test_reminders_come_from_what_is_open(client: TestClient, me: Headers, clock: Clock) -> None:
    add_goal(client, me, "late goal", "2026-03-08")
    add_goal(client, me, "next week", "2026-03-18")
    project = add_project(client, me, status="in_progress", deadline="2026-03-14")
    task = {"title": "Write tests", "due_date": "2026-03-12"}
    client.post(f"/api/projects/{project}/tasks", headers=me, json=task)
    paused = add_project(client, me, "Paused", status="on_hold", deadline="2026-03-01")
    client.post(f"/api/projects/{paused}/tasks", headers=me, json=task)
    job = add_application(client, me, status="applied", follow_up_on="2026-03-11")
    add_interview(client, me, job, "2026-03-12T10:00:00+05:30")

    found = [(item["title"], item["detail"], item["late"]) for item in notifications(client, me)]
    assert found == [
        ("late goal", "Goal was due 3 days ago", True),
        ("Follow up with Acme", "Follow-up is due today", False),
        ("Write tests", "Task in RAG is due tomorrow", False),
        ("Technical at Acme", "Interview tomorrow", False),
        ("RAG", "Project is due in 3 days", False),
    ]


def test_reading_and_muting(client: TestClient, me: Headers, sign_in: Any, clock: Clock) -> None:
    goal = add_goal(client, me, "Read a paper", "2026-03-11")
    key = notifications(client, me)[0]["key"]
    url = "/api/notifications/read"
    for _ in range(2):  # reading twice is fine
        response = client.post(url, headers=me, json={"keys": [key, "made up"]})
        assert [item["read"] for item in response.json()] == [True]
    clock.move(days=1)  # now it is late, which is news
    assert [item["read"] for item in notifications(client, me)] == [False]

    add_goal(client, stranger := sign_in(), "theirs", "2026-03-11")
    assert [item["title"] for item in notifications(client, stranger)] == ["theirs"]

    client.patch("/api/me", headers=me, json={"muted_notifications": ["goal"]})
    assert notifications(client, me) == []
    client.patch("/api/me", headers=me, json={"muted_notifications": []})
    client.patch(f"/api/goals/{goal}", headers=me, json={"completed": True})
    assert notifications(client, me) == []


def test_streak_reminder(client: TestClient, me: Headers, clock: Clock) -> None:
    for day in range(5, 11):
        add_session(client, me, f"2026-03-{day:02}T12:00:00+05:30", 30)
    assert [item["title"] for item in notifications(client, me)] == ["6-day streak"]
    add_session(client, me, "2026-03-11T00:10:00+05:30", 30)
    assert [item["title"] for item in notifications(client, me)] == ["7-day streak reached"]


def test_search_finds_everything(
    client: TestClient, me: Headers, sign_in: Any, clock: Clock
) -> None:
    project = add_project(client, me, "Search engine", tech_stack=["Zebra DB"])
    client.post(f"/api/projects/{project}/tasks", headers=me, json={"title": "Index zebra docs"})
    add_application(client, me, "Zebra Labs")
    add_skill(client, me, "Zebra")
    add_goal(client, me, "Read about zebra", "2026-03-11")
    add_session(client, me, "2026-03-11T00:10:00+05:30", 30, learned="zebra notes\nmore")
    add_problem(client, me, "Zebra puzzle")

    results = client.get("/api/search?q= ZEBRA ", headers=me).json()
    assert [(item["kind"], item["title"]) for item in results] == [
        ("project", "Search engine"),
        ("task", "Index zebra docs"),
        ("application", "Zebra Labs"),
        ("skill", "Zebra"),
        ("goal", "Read about zebra"),
        ("session", "zebra notes"),
        ("problem", "Zebra puzzle"),
    ]
    assert results[1]["project_id"] == project
    assert results[5]["day"] == "2026-03-11"  # the local day
    assert client.get("/api/search?q=%25%25", headers=me).json() == []  # not a wildcard
    assert client.get("/api/search?q=z", headers=me).status_code == 422
    assert client.get("/api/search?q=zebra", headers=sign_in()).json() == []


@pytest.fixture
def full_account(client: TestClient, me: Headers, clock: Clock, model: FakeModel) -> Headers:
    """At least one row in every table."""
    goal = add_goal(client, me, "g", "2026-03-11")
    key = notifications(client, me)[0]["key"]
    client.post("/api/notifications/read", headers=me, json={"keys": [key]})
    client.patch(f"/api/goals/{goal}", headers=me, json={"completed": True})
    add_session(client, me, "2026-03-10T12:00:00+05:30", 30)
    review = {"accomplished": "a", "missed": "", "blocker": "", "learned": "", "improve": ""}
    client.put("/api/reviews/2026-03-10", headers=me, json=review)
    add_problem(client, me)
    project = add_project(client, me)
    client.post(f"/api/projects/{project}/tasks", headers=me, json={"title": "t"})
    client.post(f"/api/projects/{project}/milestones", headers=me, json={"title": "m"})
    skill = add_skill(client, me)
    add_evidence(client, me, skill, "exercise")
    client.patch(f"/api/skills/{skill}", headers=me, json={"level": 2})
    job = add_application(client, me, status="applied")
    add_interview(client, me, job, "2026-03-12T10:00:00+05:30")
    model.will(use(("suggest_goal", GOAL)), AIMessage("One idea."))
    ask(client, me)
    return me


def test_export_has_every_table(client: TestClient, full_account: Headers, sign_in: Any) -> None:
    """This fails when someone adds a table and forgets the export."""
    data = client.get("/api/me/export", headers=full_account).json()
    tables = set(Base.metadata.tables) - {"users", "notification_reads"}
    assert set(data) == tables | {"profile", "exported_at"}
    assert [name for name in tables if not data[name]] == []
    assert data["profile"]["timezone"] == "Asia/Kolkata"
    assert "user_id" not in data["goals"][0]

    stranger = client.get("/api/me/export", headers=sign_in()).json()
    # A new person has only the default subjects and topics.
    assert {name for name in tables if stranger[name]} == {"subjects", "topics"}


def test_delete_removes_only_my_data(
    client: TestClient, db: Session, full_account: Headers, sign_in: Any
) -> None:
    other = sign_in()
    add_goal(client, other, "keep me", "2026-03-11")
    assert client.delete("/api/me", headers=full_account).status_code == 204
    assert client.get("/api/goals", headers=other).json()[0]["title"] == "keep me"
    left = {
        name: db.scalar(select(func.count()).select_from(table))
        for name, table in Base.metadata.tables.items()
    }
    assert left["users"] == db.scalar(select(func.count()).select_from(User)) == 1
    assert {name for name, count in left.items() if count} == {
        "users",
        "goals",
        "subjects",
        "topics",
    }
    # Signing in again starts with an empty workspace.
    assert client.get("/api/goals", headers=full_account).json() == []
