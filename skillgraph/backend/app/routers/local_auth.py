import re
import uuid
from datetime import UTC, datetime
from typing import Any

from fastapi import APIRouter, HTTPException, status

from app.auth import create_local_token, hash_password
from app.config import get_settings
from app.db import LocalStore, get_store
from app.models import (
    Education,
    ForgotPasswordRequest,
    LocalAuthResponse,
    LocalLoginRequest,
    LocalSignupRequest,
    StreakInfo,
    UserProfile,
)

router = APIRouter(prefix="/api/auth/local", tags=["local-auth"])

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _ensure_local_mode() -> LocalStore:
    settings = get_settings()
    if settings.use_firebase:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": {"code": "disabled", "message": "Local auth is disabled when Firebase is configured."}},
        )
    store = get_store()
    assert isinstance(store, LocalStore)
    return store


@router.post("/signup", response_model=LocalAuthResponse)
def local_signup(body: LocalSignupRequest) -> LocalAuthResponse:
    store = _ensure_local_mode()
    email = body.email.strip().lower()
    if not EMAIL_RE.match(email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"error": {"code": "auth/invalid-email", "message": "Enter a valid email address."}},
        )
    if len(body.password) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"error": {"code": "auth/weak-password", "message": "Password must be at least 8 characters."}},
        )
    if store.get_auth_account(email):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"error": {"code": "auth/email-already-in-use", "message": "An account with this email already exists. Try signing in."}},
        )

    uid = f"local_{uuid.uuid4().hex[:12]}"
    display_name = body.display_name.strip() or email.split("@")[0].replace(".", " ").title()
    store.set_auth_account(
        email,
        {
            "uid": uid,
            "email": email,
            "password_hash": hash_password(body.password),
            "role": body.role,
            "display_name": display_name,
        },
    )
    profile = UserProfile(
        uid=uid,
        email=email,
        display_name=display_name,
        role=body.role,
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
    token = create_local_token(uid, email, display_name, body.role)
    return LocalAuthResponse(token=token, user=profile)


@router.post("/login", response_model=LocalAuthResponse)
def local_login(body: LocalLoginRequest) -> LocalAuthResponse:
    store = _ensure_local_mode()
    email = body.email.strip().lower()
    if not EMAIL_RE.match(email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"error": {"code": "auth/invalid-email", "message": "Enter a valid email address."}},
        )

    acc = store.get_auth_account(email)
    if not acc or acc.get("password_hash") != hash_password(body.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"error": {"code": "auth/invalid-credential", "message": "Incorrect email or password."}},
        )

    uid = acc["uid"]
    profile_raw = store.get_user(uid)
    if not profile_raw:
        profile = UserProfile(
            uid=uid,
            email=email,
            display_name=acc.get("display_name", "Student"),
            role=acc.get("role", "student"),
            created_at=datetime.now(UTC).isoformat(),
            onboarded=False,
        )
        store.set_user(uid, profile.model_dump())
    else:
        profile = UserProfile.model_validate(profile_raw)

    token = create_local_token(uid, email, profile.display_name, profile.role)
    return LocalAuthResponse(token=token, user=profile)


@router.post("/demo", response_model=LocalAuthResponse)
def local_demo_login(payload: dict[str, Any] | None = None) -> LocalAuthResponse:
    store = _ensure_local_mode()
    role = (payload or {}).get("role", "student")
    email = "officer@skillgraph.app" if role == "officer" else "demo@skillgraph.app"
    acc = store.get_auth_account(email)
    if not acc:
        from scripts.seed_demo import seed_local_demo

        seed_local_demo()
        acc = store.get_auth_account(email)
    assert acc is not None
    uid = acc["uid"]
    profile = UserProfile.model_validate(store.get_user(uid))
    token = create_local_token(uid, email, profile.display_name, profile.role)
    return LocalAuthResponse(token=token, user=profile)


@router.post("/forgot-password")
def local_forgot_password(body: ForgotPasswordRequest) -> dict[str, str]:
    _ensure_local_mode()
    email = body.email.strip().lower()
    if not EMAIL_RE.match(email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"error": {"code": "auth/invalid-email", "message": "Enter a valid email address."}},
        )
    return {
        "status": "ok",
        "message": "If an account exists for that email, reset instructions have been sent.",
    }
