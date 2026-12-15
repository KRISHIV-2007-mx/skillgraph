from datetime import UTC, datetime
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status

from app.auth import get_current_user
from app.db import get_store
from app.models import Education, ProfileUpdate, StreakInfo, UserProfile
from app.services.skills_engine import engine

router = APIRouter(prefix="/api/me", tags=["profile"])


def ensure_profile(user: dict[str, Any]) -> UserProfile:
    store = get_store()
    uid = user["uid"]
    existing = store.get_user(uid)
    if existing:
        return UserProfile.model_validate(existing)

    email = user.get("email", f"{uid}@skillgraph.app")
    display_name = (
        user.get("name")
        or user.get("display_name")
        or (email.split("@")[0].replace(".", " ").title() if "@" in email else "Student")
    )
    role = "officer" if user.get("role") == "officer" else "student"
    profile = UserProfile(
        uid=uid,
        email=email,
        display_name=display_name,
        photo_url=user.get("picture"),
        role=role,
        created_at=datetime.now(UTC).isoformat(),
        onboarded=False,
        education=Education(),
        interests=[],
        target_role_id="cybersecurity_analyst",
        skills=[],
        streak=StreakInfo(current=1, last_active_date=datetime.now(UTC).strftime("%Y-%m-%d")),
        achievements=[],
    )
    store.set_user(uid, profile.model_dump())
    return profile


@router.get("", response_model=UserProfile)
def get_me(user: dict[str, Any] = Depends(get_current_user)) -> UserProfile:
    return ensure_profile(user)


@router.put("/profile", response_model=UserProfile)
def update_profile(
    body: ProfileUpdate,
    user: dict[str, Any] = Depends(get_current_user),
) -> UserProfile:
    store = get_store()
    profile = ensure_profile(user)

    if body.display_name is not None and body.display_name.strip():
        profile.display_name = body.display_name.strip()
    if body.education is not None:
        profile.education = body.education
    if body.interests is not None:
        profile.interests = [i.strip() for i in body.interests if i.strip()]
    if body.target_role_id is not None:
        if not engine.get_role(body.target_role_id):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"error": {"code": "invalid_role", "message": "Selected career role does not exist."}},
            )
        profile.target_role_id = body.target_role_id
    if body.skills is not None:
        profile.skills = engine.normalize_user_skills(
            [s.model_dump() for s in body.skills]
        )
    if body.onboarded is not None:
        profile.onboarded = body.onboarded
    elif body.skills is not None or body.target_role_id is not None:
        profile.onboarded = True

    store.set_user(profile.uid, profile.model_dump())
    return profile


@router.delete("")
def delete_me(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, str]:
    store = get_store()
    store.delete_user(user["uid"])
    return {"status": "deleted"}
