from datetime import UTC, datetime
from typing import Any

from app.models import AnalysisResponse, RoadmapResponse, UserProfile
from app.services.gemini import enhance_roadmap_with_ai
from app.services.skills_engine import engine


def compute_achievements(profile: UserProfile, analysis: AnalysisResponse | None, roadmap: RoadmapResponse | None) -> list[str]:
    earned = set(profile.achievements)
    if profile.streak.current >= 7:
        earned.add("Consistency")
    if roadmap and any(s.status == "done" for s in roadmap.steps):
        earned.add("Goal Achiever")
    if analysis and sum(1 for s in analysis.skills if s.status == "strong") >= 2:
        earned.add("Quiz Master")
    return sorted(earned)


def build_and_enhance_roadmap(
    analysis: AnalysisResponse,
    completed_step_ids: set[str] | None = None,
) -> RoadmapResponse:
    base = engine.build_roadmap(analysis, completed_step_ids=completed_step_ids)
    return enhance_roadmap_with_ai(analysis, base)


def recalculate_roadmap_statuses(roadmap: dict[str, Any]) -> dict[str, Any]:
    """Ensure exactly the first incomplete step is next_up and subsequent ones are locked."""
    steps = roadmap.get("steps", [])
    next_assigned = False
    for step in steps:
        if step.get("status") == "done":
            continue
        if not next_assigned:
            step["status"] = "next_up"
            next_assigned = True
        else:
            step["status"] = "locked"
    roadmap["generated_at"] = roadmap.get("generated_at") or datetime.now(UTC).isoformat()
    return roadmap
