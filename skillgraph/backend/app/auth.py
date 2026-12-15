import base64
import hashlib
import hmac
import json
import time
from typing import Any

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.config import get_settings

bearer = HTTPBearer(auto_error=False)


def _init_firebase_if_needed() -> bool:
    settings = get_settings()
    if not settings.use_firebase:
        return False
    import firebase_admin

    if not firebase_admin._apps:
        firebase_admin.initialize_app()
    return True


def hash_password(password: str, salt: str = "skillgraph-salt") -> str:
    return hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000
    ).hex()


def create_local_token(
    uid: str, email: str, name: str = "", role: str = "student"
) -> str:
    settings = get_settings()
    payload = {
        "uid": uid,
        "email": email,
        "name": name,
        "role": role,
        "exp": int(time.time()) + 60 * 60 * 24 * 7,
    }
    raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    b64 = base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")
    sig = hmac.new(
        settings.local_auth_secret.encode("utf-8"),
        b64.encode("ascii"),
        hashlib.sha256,
    ).hexdigest()
    return f"sg_local.{b64}.{sig}"


def verify_local_token(token: str) -> dict[str, Any]:
    if not token.startswith("sg_local."):
        raise ValueError("Not a local token")
    parts = token.split(".")
    if len(parts) != 3:
        raise ValueError("Malformed local token")
    _, b64, sig = parts
    settings = get_settings()
    expected = hmac.new(
        settings.local_auth_secret.encode("utf-8"),
        b64.encode("ascii"),
        hashlib.sha256,
    ).hexdigest()
    if not hmac.compare_digest(sig, expected):
        raise ValueError("Invalid token signature")
    padded = b64 + "=" * (-len(b64) % 4)
    payload = json.loads(base64.urlsafe_b64decode(padded.encode("ascii")))
    if payload.get("exp", 0) < time.time():
        raise ValueError("Token expired")
    return payload


def get_current_user(
    cred: HTTPAuthorizationCredentials | None = Depends(bearer),
) -> dict[str, Any]:
    if cred is None or not cred.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"error": {"code": "no_token", "message": "Sign in required."}},
        )

    token = cred.credentials
    settings = get_settings()

    if settings.use_firebase:
        try:
            _init_firebase_if_needed()
            from firebase_admin import auth as fb_auth

            decoded = fb_auth.verify_id_token(token, check_revoked=False)
            return decoded
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={
                    "error": {
                        "code": "bad_token",
                        "message": "Session expired. Sign in again.",
                    }
                },
            )

    try:
        return verify_local_token(token)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "error": {
                    "code": "bad_token",
                    "message": "Session expired. Sign in again.",
                }
            },
        )
