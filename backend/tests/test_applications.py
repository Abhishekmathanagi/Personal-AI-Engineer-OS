from typing import Any

import pytest
from fastapi.testclient import TestClient

from tests.conftest import Clock, Headers
from tests.test_projects import add_project
from tests.test_skills import add_evidence, add_skill


def add_application(
    client: TestClient, headers: Headers, company: str = "Acme", **extra: Any
) -> str:
    body = {"company": company, "role": "AI Engineer", **extra}
    response = client.post("/api/applications", headers=headers, json=body)
    assert response.status_code == 201, response.text
    return response.json()["id"]


def move(client: TestClient, headers: Headers, application: str, status: str) -> dict[str, Any]:
    url = f"/api/applications/{application}"
    return client.patch(url, headers=headers, json={"status": status}).json()


def stages(application: dict[str, Any]) -> list[str]:
    return [event["status"] for event in application["events"]]


def test_history_follows_the_status(client: TestClient, me: Headers, clock: Clock) -> None:
    job = add_application(client, me)
    applied = move(client, me, job, "applied")
    assert applied["applied_on"] == "2026-03-11"  # the user's date, not the UTC one
    clock.move(days=1)
    move(client, me, job, "interview")
    clock.move(days=1)
    # Assessments can come before or after interviews, so neither removes the other.
    both = move(client, me, job, "assessment")
    assert stages(both) == ["saved", "applied", "interview", "assessment"]
    clock.move(days=1)
    assert stages(move(client, me, job, "offer"))[-1] == "offer"
    # A wrong drag can be undone without counting as an offer forever.
    assert "offer" not in stages(move(client, me, job, "interview"))
    back = move(client, me, job, "saved")
    assert (stages(back), back["applied_on"]) == (["saved"], None)


def test_rates_wait_for_enough_applications(client: TestClient, me: Headers, clock: Clock) -> None:
    jobs = [add_application(client, me, f"C{i}", status="applied") for i in range(4)]
    add_application(client, me, "only saved")
    move(client, me, jobs[0], "interview")
    stats = client.get("/api/applications/stats", headers=me).json()
    assert (stats["total"], stats["sent"], stats["interview_rate"]) == (5, 4, None)

    add_application(client, me, "old", status="applied", applied_on="2026-02-01")
    move(client, me, jobs[0], "rejected")  # it still reached an interview
    move(client, me, jobs[1], "offer")
    stats = client.get("/api/applications/stats", headers=me).json()
    assert (stats["sent"], stats["sent_this_month"]) == (5, 4)
    assert (stats["assessment_rate"], stats["interview_rate"]) == (0, 40)
    assert (stats["offer_rate"], stats["rejection_rate"]) == (20, 20)


def test_resume_versions_are_compared(client: TestClient, me: Headers, clock: Clock) -> None:
    first = add_application(client, me, status="applied", resume_version="v1")
    add_application(client, me, status="applied", resume_version="v1")
    add_application(client, me, status="applied", resume_version="v2")
    add_application(client, me, status="applied")
    move(client, me, first, "interview")
    assert client.get("/api/applications/stats", headers=me).json()["resumes"] == [
        {"version": "v1", "sent": 2, "interviews": 1},
        {"version": "v2", "sent": 1, "interviews": 0},
    ]


def interview(at: str, **extra: Any) -> dict[str, Any]:
    return {"round_name": "Round 1", "kind": "technical", "scheduled_at": at, **extra}


def test_interviews(client: TestClient, me: Headers, clock: Clock) -> None:
    url = f"/api/applications/{add_application(client, me, status='applied')}"
    body = interview("2026-03-20T10:00:00+05:30")
    data = client.post(f"{url}/interviews", headers=me, json=body).json()
    assert (data["status"], stages(data)) == ("interview", ["applied", "interview"])
    item_url = f"{url}/interviews/{data['interviews'][0]['id']}"
    data = client.patch(item_url, headers=me, json={"outcome": "passed"}).json()
    assert data["interviews"][0]["outcome"] == "passed"
    assert data["interviews"][0]["scheduled_at"] == "2026-03-20T04:30:00Z"
    assert client.delete(item_url, headers=me).json()["interviews"] == []
    no_timezone = interview("2026-03-20T10:00:00")
    assert client.post(f"{url}/interviews", headers=me, json=no_timezone).status_code == 422


def test_agenda_shows_what_needs_doing(client: TestClient, me: Headers, clock: Clock) -> None:
    add_application(client, me, "late", status="applied", follow_up_on="2026-03-01")
    add_application(client, me, "far away", status="applied", follow_up_on="2026-06-01")
    add_application(client, me, "closed", status="rejected", follow_up_on="2026-03-12")
    url = f"/api/applications/{add_application(client, me, 'Acme')}/interviews"
    for at in ("2026-03-01T10:00:00Z", "2026-03-12T20:00:00Z"):  # one is already over
        client.post(url, headers=me, json=interview(at))
    items = client.get("/api/applications/agenda", headers=me).json()
    assert [(item["kind"], item["company"], item["day"]) for item in items] == [
        ("follow_up", "late", "2026-03-01"),
        ("interview", "Acme", "2026-03-13"),  # already the 13th in India
    ]


def test_search_and_filters(client: TestClient, me: Headers, clock: Clock) -> None:
    add_application(client, me, "Acme", work_mode="remote")
    add_application(client, me, "100% Labs", status="applied", location="Pune")

    def found(**params: str) -> list[str]:
        page = client.get("/api/applications", headers=me, params=params).json()
        assert page["total"] == len(page["items"])
        return [item["company"] for item in page["items"]]

    assert found(search="acme") == ["Acme"]
    assert found(search="pune") == found(search="%") == ["100% Labs"]
    assert found(status="applied") == ["100% Labs"]
    assert found(work_mode="remote") == ["Acme"]
    page = client.get("/api/applications?limit=1", headers=me).json()
    assert (len(page["items"]), page["total"]) == (1, 2)


def test_career_events_reach_the_dashboard(client: TestClient, me: Headers, clock: Clock) -> None:
    skill = add_skill(client, me)
    add_evidence(client, me, skill, "feature")
    client.patch(f"/api/skills/{skill}", headers=me, json={"level": 3})
    clock.move(minutes=1)
    task = {"title": "Ship", "status": "done"}
    client.post(f"/api/projects/{add_project(client, me)}/tasks", headers=me, json=task)
    clock.move(minutes=1)
    add_application(client, me, status="applied")
    recent = client.get("/api/dashboard", headers=me).json()["recent"]
    assert [(item["kind"], item["title"]) for item in recent] == [
        ("application", "Acme to Applied"),
        ("project", "Ship (RAG)"),
        ("skill", "Python to Intermediate"),
    ]


@pytest.mark.parametrize("bad", [{"company": " "}, {"url": "ftp://x.com"}, {"status": "ghosted"}])
def test_bad_application_input_is_refused(
    client: TestClient, me: Headers, bad: dict[str, Any]
) -> None:
    url = f"/api/applications/{add_application(client, me)}"
    assert client.patch(url, headers=me, json=bad).status_code == 422
    assert client.patch(url, headers=me, json={"applied_on": "2999-01-01"}).status_code == 400


def test_one_user_cannot_reach_anothers_career_data(
    client: TestClient, me: Headers, sign_in: Any, clock: Clock
) -> None:
    skill, project, job = (
        add_skill(client, me),
        add_project(client, me),
        add_application(client, me),
    )
    evidence = add_evidence(client, me, skill, "feature")["evidence"][0]["id"]
    tasks = client.post(f"/api/projects/{project}/tasks", headers=me, json={"title": "t"}).json()
    task = tasks["tasks"][0]["id"]
    url = f"/api/projects/{project}/milestones"
    milestone = client.post(url, headers=me, json={"title": "m"}).json()["milestones"][0]["id"]
    body = interview("2026-03-20T10:00:00Z")
    interviews = client.post(f"/api/applications/{job}/interviews", headers=me, json=body).json()
    round_id = interviews["interviews"][0]["id"]

    stranger = sign_in()
    proof = {"kind": "exercise", "title": "x", "happened_on": "2026-03-01"}
    attempts: list[tuple[str, str, dict[str, Any] | None]] = [
        ("GET", f"/skills/{skill}", None),
        ("PATCH", f"/skills/{skill}", {"notes": "x"}),
        ("DELETE", f"/skills/{skill}", None),
        ("POST", f"/skills/{skill}/evidence", proof),
        ("DELETE", f"/skills/{skill}/evidence/{evidence}", None),
        ("GET", f"/projects/{project}", None),
        ("PATCH", f"/projects/{project}", {"notes": "x"}),
        ("DELETE", f"/projects/{project}", None),
        ("POST", f"/projects/{project}/tasks", {"title": "x"}),
        ("PATCH", f"/projects/{project}/tasks/{task}", {"title": "x"}),
        ("DELETE", f"/projects/{project}/tasks/{task}", None),
        ("POST", f"/projects/{project}/milestones", {"title": "x"}),
        ("PATCH", f"/projects/{project}/milestones/{milestone}", {"title": "x"}),
        ("DELETE", f"/projects/{project}/milestones/{milestone}", None),
        ("GET", f"/applications/{job}", None),
        ("PATCH", f"/applications/{job}", {"notes": "x"}),
        ("DELETE", f"/applications/{job}", None),
        ("POST", f"/applications/{job}/interviews", body),
        ("PATCH", f"/applications/{job}/interviews/{round_id}", {"feedback": "x"}),
        ("DELETE", f"/applications/{job}/interviews/{round_id}", None),
    ]
    for method, path, json in attempts:
        response = client.request(method, f"/api{path}", headers=stranger, json=json)
        assert response.status_code == 404, (method, path)

    # Their own skill or project must not become a way in to someone else's items.
    own_skill = add_skill(client, stranger)
    linked = {**proof, "project_id": project}
    own_url = f"/api/skills/{own_skill}/evidence"
    assert client.post(own_url, headers=stranger, json=linked).status_code == 404
    own_project = add_project(client, stranger)
    task_url = f"/api/projects/{own_project}/tasks/{task}"
    assert client.patch(task_url, headers=stranger, json={"title": "x"}).status_code == 404

    assert client.get("/api/projects", headers=sign_in()).json() == []
    assert client.get("/api/skills", headers=sign_in()).json() == []
    assert client.get("/api/applications", headers=sign_in()).json()["total"] == 0
    assert client.get("/api/applications/agenda", headers=sign_in()).json() == []
    assert client.get("/api/applications/stats", headers=sign_in()).json()["total"] == 0
