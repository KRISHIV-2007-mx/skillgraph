from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status

from app.auth import get_current_user
from app.services.skills_engine import engine

router = APIRouter(prefix="/api", tags=["careers"])

ROLE_SALARIES: dict[str, str] = {
    "cybersecurity_analyst": "$75k – $120k (illustrative)",
    "software_developer": "$80k – $135k (illustrative)",
    "data_analyst": "$70k – $115k (illustrative)",
}

ROLE_DEMAND: dict[str, str] = {
    "cybersecurity_analyst": "Very High",
    "software_developer": "High",
    "data_analyst": "High",
}


@router.get("/careers")
def list_careers(_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    roles = []
    for role in engine.list_roles():
        roles.append(
            {
                **role,
                "salary_range": ROLE_SALARIES.get(role["id"], "$70k – $110k (illustrative)"),
                "demand": ROLE_DEMAND.get(role["id"], "High"),
                "required_count": len(role.get("required", [])),
            }
        )
    return {"roles": roles, "skills_dictionary": engine.list_skills()}


@router.get("/careers/{role_id}")
def get_career(role_id: str, _user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    role = engine.get_role(role_id)
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": {"code": "role_not_found", "message": "Career role not found."}},
        )
    detailed_reqs = []
    for req in role.get("required", []):
        meta = engine.skills_by_id.get(req["skill_id"], {})
        detailed_reqs.append(
            {
                **req,
                "name": meta.get("name", req["skill_id"].title()),
                "category": meta.get("category", "general"),
                "prerequisites": meta.get("prerequisites", []),
                "resources": meta.get("resources", []),
            }
        )
    return {
        **role,
        "salary_range": ROLE_SALARIES.get(role["id"], "$70k – $110k (illustrative)"),
        "demand": ROLE_DEMAND.get(role["id"], "High"),
        "required": detailed_reqs,
        "edges": engine.get_role_edges(role_id),
    }
