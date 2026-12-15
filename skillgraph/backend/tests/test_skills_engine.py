import json
from pathlib import Path

from app.services.resume_parser import fallback_parse_resume
from app.services.skills_engine import SkillsEngine


def test_alias_normalization_and_thresholds() -> None:
    engine = SkillsEngine()
    skills = engine.normalize_user_skills(
        [
            {"name": "py", "level": 85},
            {"name": "bash", "level": 35},
            {"name": "tcp/ip", "level": 55},
        ]
    )
    by_id = {s.skill_id: s for s in skills}
    assert by_id["python"].name == "Python"
    assert by_id["linux"].name == "Linux"
    assert by_id["networking"].name == "Networking"

    assert engine.status_for_level(70) == "strong"
    assert engine.status_for_level(55) == "intermediate"
    assert engine.status_for_level(35) == "needs_work"
    assert engine.status_for_level(10) == "missing"


def test_sample_student_cybersecurity_analysis_and_topological_order() -> None:
    engine = SkillsEngine()
    sample_path = Path(__file__).resolve().parent.parent / "app" / "data" / "sample_student.json"
    sample = json.loads(sample_path.read_text(encoding="utf-8"))

    skills = engine.normalize_user_skills(sample["skills"])
    analysis1 = engine.analyze(skills, "cybersecurity_analyst")
    analysis2 = engine.analyze(skills, "cybersecurity_analyst")

    # Deterministic calculation
    assert analysis1.readiness == analysis2.readiness
    assert 0 <= analysis1.readiness <= 100
    assert analysis1.match_percent > 0

    roadmap = engine.build_roadmap(analysis1)
    step_ids = [s.skill_id for s in roadmap.steps]
    assert "linux" in step_ids
    assert "siem" in step_ids
    assert step_ids.index("linux") < step_ids.index("siem")
    assert step_ids.index("networking") < step_ids.index("siem")
    assert roadmap.steps[0].status == "next_up"
    assert all(s.status == "locked" for s in roadmap.steps[1:])


def test_resume_fallback_parser() -> None:
    text = """
    Krishiv M - B.E. Computer Science
    Built 3 Python scripts for automated log analysis and Linux bash monitoring.
    Completed coursework in Networking and SQL databases.
    """
    parsed = fallback_parse_resume(text)
    names = {s.name for s in parsed.skills}
    assert "Python" in names
    assert "Linux" in names
    assert "Networking" in names
    assert "SQL" in names
    assert "Computer Science" in parsed.education
