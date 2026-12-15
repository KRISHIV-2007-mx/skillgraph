from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import db
from app.db import LocalStore
from app.main import create_app


@pytest.fixture
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> TestClient:
    temp_db = LocalStore(tmp_path / "test_db.json")
    monkeypatch.setattr(db, "_local_store", temp_db)
    monkeypatch.setattr("app.db.get_store", lambda: temp_db)
    monkeypatch.setattr("app.routers.profile.get_store", lambda: temp_db)
    monkeypatch.setattr("app.routers.analysis.get_store", lambda: temp_db)
    monkeypatch.setattr("app.routers.roadmap.get_store", lambda: temp_db)
    monkeypatch.setattr("app.routers.analytics.get_store", lambda: temp_db)
    monkeypatch.setattr("app.routers.local_auth.get_store", lambda: temp_db)
    monkeypatch.setattr("app.main.get_store", lambda: temp_db)
    app = create_app()
    return TestClient(app)


def test_health_and_end_to_end_flow(client: TestClient) -> None:
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"

    # Unauthenticated request rejected
    assert client.get("/api/me").status_code == 401

    # Sign up a student
    signup = client.post(
        "/api/auth/local/signup",
        json={"email": "alice@example.com", "password": "Password123", "display_name": "Alice"},
    )
    assert signup.status_code == 200
    token = signup.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Profile update & onboarding
    prof = client.put(
        "/api/me/profile",
        headers=headers,
        json={
            "display_name": "Alice A",
            "education": {"degree": "B.Tech CS", "year": 3, "college": "MIT"},
            "interests": ["security"],
            "skills": [{"name": "Python", "level": 80}, {"name": "Linux", "level": 30}],
            "target_role_id": "cybersecurity_analyst",
        },
    )
    assert prof.status_code == 200
    assert prof.json()["onboarded"] is True

    # Run analysis & generate roadmap
    analysis = client.post("/api/analysis", headers=headers, json={"role_id": "cybersecurity_analyst"})
    assert analysis.status_code == 200
    initial_readiness = analysis.json()["readiness"]

    roadmap = client.post("/api/roadmap/generate", headers=headers)
    assert roadmap.status_code == 200
    steps = roadmap.json()["steps"]
    assert steps[0]["status"] == "next_up"
    first_step_id = steps[0]["id"]

    # Complete first step -> unlocks second step and increases readiness
    patched = client.patch(f"/api/roadmap/steps/{first_step_id}", headers=headers, json={"done": True})
    assert patched.status_code == 200
    patched_steps = patched.json()["steps"]
    assert patched_steps[0]["status"] == "done"
    if len(patched_steps) > 1:
        assert patched_steps[1]["status"] == "next_up"

    updated_analysis = client.get("/api/analysis/latest", headers=headers)
    assert updated_analysis.status_code == 200
    assert updated_analysis.json()["readiness"] > initial_readiness

    # Student cannot access officer cohort analytics
    cohort_forbidden = client.get("/api/analytics/cohort", headers=headers)
    assert cohort_forbidden.status_code == 403

    # Officer can access cohort analytics
    officer_signup = client.post(
        "/api/auth/local/signup",
        json={
            "email": "officer2@example.com",
            "password": "Password123",
            "display_name": "Officer",
            "role": "officer",
        },
    )
    assert officer_signup.status_code == 200
    off_headers = {"Authorization": f"Bearer {officer_signup.json()['token']}"}
    cohort_ok = client.get("/api/analytics/cohort", headers=off_headers)
    assert cohort_ok.status_code == 200
    assert cohort_ok.json()["students"] >= 1
