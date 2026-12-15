from datetime import UTC, datetime
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status

from app.auth import get_current_user
from app.db import get_store
from app.models import AnalysisRequest, AnalysisResponse
from app.routers.profile import ensure_profile
from app.services.gemini import explain_gap_with_ai
from app.services.skills_engine import engine

router = APIRouter(prefix="/api/analysis", tags=["analysis"])


@router.post("", response_model=AnalysisResponse)
def run_analysis(
    body: AnalysisRequest,
    user: dict[str, Any] = Depends(get_current_user),
) -> AnalysisResponse:
    store = get_store()
    profile = ensure_profile(user)
    role_id = body.role_id or profile.target_role_id or "cybersecurity_analyst"

    if not engine.get_role(role_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"error": {"code": "invalid_role", "message": "Unknown target role."}},
        )

    analysis = engine.analyze(profile.skills, role_id)
    analysis.summary = explain_gap_with_ai(analysis)

    store.save_analysis(profile.uid, analysis.model_dump())

    # Record progress snapshot for today
    today = datetime.now(UTC).strftime("%Y-%m-%d")
    mastered = sum(1 for s in analysis.skills if s.status == "strong")
    store.save_progress(
        profile.uid,
        today,
        {"readiness": analysis.readiness, "skills_mastered": mastered},
    )
    return analysis


@router.get("/latest", response_model=AnalysisResponse)
def get_latest_analysis(
    user: dict[str, Any] = Depends(get_current_user),
) -> AnalysisResponse:
    store = get_store()
    profile = ensure_profile(user)
    latest = store.get_latest_analysis(profile.uid)
    if latest and latest.get("role_id") == profile.target_role_id:
        return AnalysisResponse.model_validate(latest)

    # Compute dynamically if none exists yet for target role
    analysis = engine.analyze(profile.skills, profile.target_role_id)
    store.save_analysis(profile.uid, analysis.model_dump())
    return analysis
