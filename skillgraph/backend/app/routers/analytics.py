from collections import defaultdict
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status

from app.auth import get_current_user
from app.db import get_store
from app.models import (
    CohortAnalyticsResponse,
    CohortGapItem,
    ProgressPoint,
    StudentAnalyticsResponse,
    UserProfile,
)
from app.routers.profile import ensure_profile
from app.services.roadmap_builder import compute_achievements
from app.services.skills_engine import engine

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/student", response_model=StudentAnalyticsResponse)
def student_analytics(
    user: dict[str, Any] = Depends(get_current_user),
) -> StudentAnalyticsResponse:
    store = get_store()
    profile = ensure_profile(user)
    analysis = engine.analyze(profile.skills, profile.target_role_id)

    total_skills = len(analysis.skills)
    mastered = sum(1 for s in analysis.skills if s.status == "strong")
    roadmap_raw = store.get_roadmap(profile.uid)
    if roadmap_raw and roadmap_raw.get("steps"):
        steps = roadmap_raw["steps"]
        done_steps = sum(1 for s in steps if s.get("status") == "done")
        overall_progress = round((done_steps / len(steps)) * 100)
    else:
        overall_progress = analysis.readiness

    history_raw = store.get_progress_history(profile.uid)
    history = [ProgressPoint.model_validate(pt) for pt in history_raw]
    if not history:
        history = [
            ProgressPoint(
                date=profile.created_at[:10],
                readiness=analysis.readiness,
                skills_mastered=mastered,
            )
        ]

    achievements = compute_achievements(profile, analysis, None)
    return StudentAnalyticsResponse(
        streak=profile.streak.current,
        skills_mastered=mastered,
        total_skills=total_skills,
        readiness=analysis.readiness,
        overall_progress=overall_progress,
        achievements=achievements,
        history=history,
    )


@router.get("/cohort", response_model=CohortAnalyticsResponse)
def cohort_analytics(
    user: dict[str, Any] = Depends(get_current_user),
) -> CohortAnalyticsResponse:
    store = get_store()
    profile = ensure_profile(user)
    if profile.role != "officer":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "error": {
                    "code": "forbidden",
                    "message": "Placement officer access required.",
                }
            },
        )

    all_users = store.list_all_users()
    students = [UserProfile.model_validate(u) for u in all_users if u.get("role", "student") == "student"]
    if not students:
        return CohortAnalyticsResponse(students=0, avg_readiness=0, top_gaps=[])

    gap_counts: dict[str, int] = defaultdict(int)
    level_totals: dict[str, list[int]] = defaultdict(list)
    readiness_sum = 0

    for stu in students:
        analysis = engine.analyze(stu.skills, stu.target_role_id)
        readiness_sum += analysis.readiness
        for sk in analysis.skills:
            level_totals[sk.skill_id].append(sk.level)
            if sk.status in ("missing", "needs_work"):
                gap_counts[sk.skill_id] += 1

    top_gaps = []
    for sid, count in sorted(gap_counts.items(), key=lambda x: x[1], reverse=True)[:8]:
        levels = level_totals[sid]
        avg_lvl = round(sum(levels) / len(levels)) if levels else 0
        top_gaps.append(
            CohortGapItem(
                skill_id=sid,
                skill=engine.canonical_name(sid),
                missing_count=count,
                avg_level=avg_lvl,
            )
        )

    return CohortAnalyticsResponse(
        students=len(students),
        avg_readiness=round(readiness_sum / len(students)),
        top_gaps=top_gaps,
    )
