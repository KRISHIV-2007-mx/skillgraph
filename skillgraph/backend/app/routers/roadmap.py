from datetime import UTC, datetime
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.auth import get_current_user
from app.db import get_store
from app.models import AnalysisResponse, ProjectItem, RoadmapResponse, StepPatchRequest, UserSkill
from app.routers.profile import ensure_profile
from app.services.roadmap_builder import (
    build_and_enhance_roadmap,
    compute_achievements,
    recalculate_roadmap_statuses,
)
from app.services.skills_engine import engine

router = APIRouter(prefix="/api", tags=["roadmap"])


def _get_or_create_analysis(uid: str) -> AnalysisResponse:
    store = get_store()
    profile_raw = store.get_user(uid) or {}
    role_id = profile_raw.get("target_role_id", "cybersecurity_analyst")
    latest = store.get_latest_analysis(uid)
    if latest and latest.get("role_id") == role_id:
        return AnalysisResponse.model_validate(latest)
    skills = [UserSkill.model_validate(s) for s in profile_raw.get("skills", [])]
    analysis = engine.analyze(skills, role_id)
    store.save_analysis(uid, analysis.model_dump())
    return analysis


@router.post("/roadmap/generate", response_model=RoadmapResponse)
def generate_roadmap(
    user: dict[str, Any] = Depends(get_current_user),
) -> RoadmapResponse:
    store = get_store()
    profile = ensure_profile(user)
    analysis = _get_or_create_analysis(profile.uid)
    roadmap = build_and_enhance_roadmap(analysis)
    store.save_roadmap(profile.uid, roadmap.model_dump())
    return roadmap


@router.get("/roadmap", response_model=RoadmapResponse)
def get_roadmap(
    user: dict[str, Any] = Depends(get_current_user),
) -> RoadmapResponse:
    store = get_store()
    profile = ensure_profile(user)
    existing = store.get_roadmap(profile.uid)
    if existing and existing.get("role_id") == profile.target_role_id:
        return RoadmapResponse.model_validate(recalculate_roadmap_statuses(existing))

    analysis = _get_or_create_analysis(profile.uid)
    roadmap = build_and_enhance_roadmap(analysis)
    store.save_roadmap(profile.uid, roadmap.model_dump())
    return roadmap


@router.patch("/roadmap/steps/{step_id}", response_model=RoadmapResponse)
def patch_roadmap_step(
    step_id: str,
    body: StepPatchRequest,
    user: dict[str, Any] = Depends(get_current_user),
) -> RoadmapResponse:
    store = get_store()
    profile = ensure_profile(user)
    roadmap_raw = store.get_roadmap(profile.uid)
    if not roadmap_raw:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": {"code": "no_roadmap", "message": "Generate a roadmap first."}},
        )

    target_step = None
    for step in roadmap_raw.get("steps", []):
        if step.get("id") == step_id:
            target_step = step
            break

    if not target_step:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": {"code": "step_not_found", "message": "Roadmap step not found."}},
        )

    was_done = target_step.get("status") == "done"
    target_step["status"] = "done" if body.done else "next_up"
    recalculate_roadmap_statuses(roadmap_raw)
    store.save_roadmap(profile.uid, roadmap_raw)

    # Update user's skill proficiency and streak when step completion changes
    if body.done and not was_done:
        sid = target_step.get("skill_id", "")
        role = engine.get_role(profile.target_role_id) or {}
        req_target = 70
        for r in role.get("required", []):
            if r["skill_id"] == sid:
                req_target = int(r.get("required", 70))
                break

        found = False
        for sk in profile.skills:
            if sk.skill_id == sid:
                sk.level = min(100, max(sk.level + 20, req_target))
                found = True
                break
        if not found and sid:
            profile.skills.append(
                UserSkill(
                    skill_id=sid,
                    name=engine.canonical_name(sid),
                    level=req_target,
                    source="manual",
                )
            )

        today = datetime.now(UTC).strftime("%Y-%m-%d")
        if profile.streak.last_active_date != today:
            profile.streak.current += 1
            profile.streak.last_active_date = today

    # Recompute analysis & achievements so readiness updates immediately
    new_analysis = engine.analyze(profile.skills, profile.target_role_id)
    store.save_analysis(profile.uid, new_analysis.model_dump())

    roadmap_model = RoadmapResponse.model_validate(roadmap_raw)
    profile.achievements = compute_achievements(profile, new_analysis, roadmap_model)
    store.set_user(profile.uid, profile.model_dump())

    today = datetime.now(UTC).strftime("%Y-%m-%d")
    mastered = sum(1 for s in new_analysis.skills if s.status == "strong")
    store.save_progress(
        profile.uid,
        today,
        {"readiness": new_analysis.readiness, "skills_mastered": mastered},
    )
    return roadmap_model


@router.get("/projects")
def get_projects(
    role_id: str | None = Query(default=None),
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, list[ProjectItem]]:
    profile = ensure_profile(user)
    target_role = role_id or profile.target_role_id
    if not engine.get_role(target_role):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": {"code": "role_not_found", "message": "Role not found."}},
        )
    analysis = engine.analyze(profile.skills, target_role)
    projects = engine.recommend_projects(analysis)
    store = get_store()
    roadmap = store.get_roadmap(profile.uid)
    added_titles = {
        s.get("title", "") for s in (roadmap or {}).get("steps", [])
    }
    for p in projects:
        if f"Project: {p.title}" in added_titles:
            p.added_to_roadmap = True
    return {"projects": projects}


@router.post("/projects/{project_id}/add", response_model=RoadmapResponse)
def add_project_to_roadmap(
    project_id: str,
    user: dict[str, Any] = Depends(get_current_user),
) -> RoadmapResponse:
    store = get_store()
    profile = ensure_profile(user)
    analysis = _get_or_create_analysis(profile.uid)
    projects = engine.recommend_projects(analysis)
    chosen = next((p for p in projects if p.id == project_id), None)
    if not chosen:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": {"code": "project_not_found", "message": "Project not found."}},
        )

    roadmap_raw = store.get_roadmap(profile.uid)
    if not roadmap_raw:
        roadmap_raw = build_and_enhance_roadmap(analysis).model_dump()

    steps = roadmap_raw.get("steps", [])
    project_title = f"Project: {chosen.title}"
    if not any(s.get("title") == project_title for s in steps):
        next_order = len(steps) + 1
        primary_skill = chosen.skills[0] if chosen.skills else "python"
        steps.append(
            {
                "id": f"proj_{chosen.id}",
                "order": next_order,
                "title": project_title,
                "skill_id": primary_skill,
                "skill_name": engine.canonical_name(primary_skill),
                "duration_hours": chosen.duration_hours,
                "level": chosen.difficulty,
                "status": "locked",
                "why": chosen.description[:140],
                "resources": [],
            }
        )
        roadmap_raw["steps"] = steps
        recalculate_roadmap_statuses(roadmap_raw)
        store.save_roadmap(profile.uid, roadmap_raw)

    return RoadmapResponse.model_validate(roadmap_raw)
