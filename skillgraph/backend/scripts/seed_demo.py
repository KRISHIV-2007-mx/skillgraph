import json
import random
import sys
from datetime import UTC, datetime, timedelta
from pathlib import Path

# Allow running as `python -m scripts.seed_demo` from backend/
BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.auth import hash_password
from app.db import LocalStore, get_store
from app.models import Education, StreakInfo, UserProfile
from app.services.roadmap_builder import build_and_enhance_roadmap
from app.services.skills_engine import engine

SAMPLE_STUDENT_PATH = BACKEND_DIR / "app" / "data" / "sample_student.json"


def seed_local_demo() -> None:
    store = get_store()
    with SAMPLE_STUDENT_PATH.open("r", encoding="utf-8") as f:
        sample = json.load(f)

    now = datetime.now(UTC)
    demo_uid = "demo_krishiv_m"
    demo_skills = engine.normalize_user_skills(sample.get("skills", []))
    demo_profile = UserProfile(
        uid=demo_uid,
        email="demo@skillgraph.app",
        display_name=sample.get("display_name", "Krishiv M"),
        role="student",
        college_id="demo_college",
        created_at=(now - timedelta(days=20)).isoformat(),
        onboarded=True,
        education=Education.model_validate(sample.get("education", {})),
        interests=sample.get("interests", ["security", "cloud"]),
        target_role_id=sample.get("target_role_id", "cybersecurity_analyst"),
        skills=demo_skills,
        streak=StreakInfo(
            current=sample.get("streak", {}).get("current", 18),
            last_active_date=now.strftime("%Y-%m-%d"),
        ),
        achievements=sample.get("achievements", ["Quiz Master", "Consistency", "Goal Achiever"]),
    )
    store.set_user(demo_uid, demo_profile.model_dump())

    demo_analysis = engine.analyze(demo_profile.skills, demo_profile.target_role_id)
    store.save_analysis(demo_uid, demo_analysis.model_dump())
    demo_roadmap = build_and_enhance_roadmap(demo_analysis)
    store.save_roadmap(demo_uid, demo_roadmap.model_dump())

    # Seed realistic 10-day readiness progression history
    base_r = max(18, demo_analysis.readiness - 18)
    for i, day_offset in enumerate([18, 15, 12, 9, 6, 3, 0]):
        d = (now - timedelta(days=day_offset)).strftime("%Y-%m-%d")
        r_val = min(demo_analysis.readiness, base_r + i * 3)
        store.save_progress(
            demo_uid,
            d,
            {"readiness": r_val, "skills_mastered": 1 + (i // 3)},
        )

    # Seed officer account
    officer_uid = "officer_placement_01"
    officer_profile = UserProfile(
        uid=officer_uid,
        email="officer@skillgraph.app",
        display_name="Dr. Meera Nair (Placement)",
        role="officer",
        college_id="demo_college",
        created_at=(now - timedelta(days=30)).isoformat(),
        onboarded=True,
        education=Education(degree="Placement Cell", year=4, college="Demo College"),
        interests=["analytics", "placements"],
        target_role_id="cybersecurity_analyst",
        skills=[],
        streak=StreakInfo(current=12, last_active_date=now.strftime("%Y-%m-%d")),
        achievements=[],
    )
    store.set_user(officer_uid, officer_profile.model_dump())

    if isinstance(store, LocalStore):
        store.set_auth_account(
            "demo@skillgraph.app",
            {
                "uid": demo_uid,
                "email": "demo@skillgraph.app",
                "password_hash": hash_password("SkillGraph123!"),
                "role": "student",
                "display_name": demo_profile.display_name,
            },
        )
        store.set_auth_account(
            "officer@skillgraph.app",
            {
                "uid": officer_uid,
                "email": "officer@skillgraph.app",
                "password_hash": hash_password("Officer123!"),
                "role": "officer",
                "display_name": officer_profile.display_name,
            },
        )

    # Seed 30 cohort students for placement analytics
    rng = random.Random(42)
    roles = ["cybersecurity_analyst", "software_developer", "data_analyst"]
    all_skills = [s["name"] for s in engine.list_skills()]
    for idx in range(1, 31):
        uid = f"cohort_student_{idx:02d}"
        role_id = roles[idx % len(roles)]
        chosen_names = rng.sample(all_skills, k=rng.randint(4, 8))
        raw_skills = [{"name": nm, "level": rng.randint(15, 88)} for nm in chosen_names]
        # Intentionally keep SIEM tools and Linux lower on average so cohort gaps mirror docs
        if rng.random() < 0.7:
            raw_skills.append({"name": "Linux", "level": rng.randint(10, 42)})
        if rng.random() < 0.8:
            raw_skills.append({"name": "SIEM tools", "level": rng.randint(5, 30)})
        stu = UserProfile(
            uid=uid,
            email=f"student{idx}@college.edu",
            display_name=f"Student {idx}",
            role="student",
            college_id="demo_college",
            created_at=(now - timedelta(days=rng.randint(1, 25))).isoformat(),
            onboarded=True,
            education=Education(degree="B.E. Computer Science", year=rng.choice([3, 4]), college="Demo College"),
            interests=["tech"],
            target_role_id=role_id,
            skills=engine.normalize_user_skills(raw_skills),
            streak=StreakInfo(current=rng.randint(1, 15)),
            achievements=[],
        )
        store.set_user(uid, stu.model_dump())


if __name__ == "__main__":
    seed_local_demo()
    print("Seeded SkillGraph demo user, officer, and 30 cohort students.")
