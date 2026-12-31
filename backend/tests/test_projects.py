from typing import Any

from fastapi.testclient import TestClient

from tests.conftest import Clock, Headers
from tests.test_skills import add_skill


def add_project(client: TestClient, headers: Headers, name: str = "RAG", **extra: Any) -> str:
    response = client.post("/api/projects", headers=headers, json=_project(name, **extra))
    assert response.status_code == 201, response.text
    return response.json()["id"]


def _project(name: str, **extra: Any) -> dict[str, Any]:
    return {"name": name, "category": "rag", **extra}


def test_progress_comes_from_finished_tasks(client: TestClient, me: Headers, clock: Clock) -> None:
    url = f"/api/projects/{add_project(client, me)}"
    client.post(f"{url}/tasks", headers=me, json={"title": "low", "priority": 1})
    project = client.post(f"{url}/tasks", headers=me, json={"title": "high", "priority": 3}).json()
    assert [task["title"] for task in project["tasks"]] == ["high", "low"]

    task_url = f"{url}/tasks/{project['tasks'][0]['id']}"
    project = client.patch(task_url, headers=me, json={"status": "done"}).json()
    assert (project["tasks_done"], project["tasks_total"]) == (1, 2)
    first = project["tasks"][0]["completed_at"]
    clock.move(hours=1)
    again = client.patch(task_url, headers=me, json={"status": "done", "title": "x"}).json()
    assert again["tasks"][0]["completed_at"] == first
    back = client.patch(task_url, headers=me, json={"status": "review"}).json()
    assert (back["tasks_done"], back["tasks"][0]["completed_at"]) == (0, None)
    assert client.delete(task_url, headers=me).json()["tasks_total"] == 1


def test_milestones(client: TestClient, me: Headers, clock: Clock) -> None:
    url = f"/api/projects/{add_project(client, me)}/milestones"
    client.post(url, headers=me, json={"title": "no date"})
    client.post(url, headers=me, json={"title": "later", "due_date": "2026-05-01"})
    project = client.post(url, headers=me, json={"title": "soon", "due_date": "2026-04-01"}).json()
    assert [item["title"] for item in project["milestones"]] == ["soon", "later", "no date"]
    item_url = f"{url}/{project['milestones'][0]['id']}"
    done = client.patch(item_url, headers=me, json={"completed": True}).json()
    assert done["milestones"][0]["completed_at"] == "2026-03-10T20:00:00Z"
    renamed = client.patch(item_url, headers=me, json={"title": "v1"}).json()["milestones"][0]
    assert (renamed["title"], renamed["completed_at"] is None) == ("v1", False)
    assert len(client.delete(item_url, headers=me).json()["milestones"]) == 2


def test_stats(client: TestClient, me: Headers, clock: Clock) -> None:
    assert client.get("/api/projects/stats", headers=me).json() == {
        "total": 0,
        "active": 0,
        "completed": 0,
        "delayed": 0,
        "average_days": None,
    }
    add_project(client, me, "late", status="in_progress", deadline="2026-03-10")
    add_project(client, me, "due today", status="review", deadline="2026-03-11")
    add_project(client, me, "paused", status="on_hold")
    done = add_project(client, me, "done", status="completed", start_date="2026-03-01")
    add_project(client, me, "quick", status="completed", start_date="2026-03-07")
    # Archiving finished work must not take it out of the results.
    client.patch(f"/api/projects/{done}", headers=me, json={"status": "archived"})
    assert client.get("/api/projects/stats", headers=me).json() == {
        "total": 5,
        "active": 2,
        "completed": 2,
        "delayed": 1,
        "average_days": 7,
    }
    reopened = client.patch(f"/api/projects/{done}", headers=me, json={"status": "review"}).json()
    assert reopened["completed_on"] is None


def test_bad_project_input_is_refused(client: TestClient, me: Headers) -> None:
    def add(**changes: Any) -> int:
        return client.post("/api/projects", headers=me, json=_project("x", **changes)).status_code

    assert add(start_date="2026-03-02", deadline="2026-03-01") == 400
    assert add(github_url="javascript:alert(1)") == 422
    assert add(tech_stack=["  "]) == 422
    assert add(status="nearly") == 422
    url = f"/api/projects/{add_project(client, me, start_date='2026-03-02')}"
    assert client.patch(url, headers=me, json={"deadline": "2026-03-01"}).status_code == 400


def test_deleting_a_project_keeps_the_skill_evidence(
    client: TestClient, me: Headers, clock: Clock
) -> None:
    skill, project = add_skill(client, me), add_project(client, me)
    body = {"kind": "project", "title": "x", "happened_on": "2026-03-11", "project_id": project}
    added = client.post(f"/api/skills/{skill}/evidence", headers=me, json=body).json()
    assert added["evidence"][0]["project"] == {"id": project, "name": "RAG"}
    assert client.delete(f"/api/projects/{project}", headers=me).status_code == 204
    kept = client.get(f"/api/skills/{skill}", headers=me).json()["evidence"]
    assert [item["project"] for item in kept] == [None]
