from unittest.mock import patch

import pytest
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials

from app.auth import create_local_token, get_current_user


def test_get_current_user_missing_token() -> None:
    with pytest.raises(HTTPException) as exc:
        get_current_user(None)
    assert exc.value.status_code == 401
    assert exc.value.detail["error"]["code"] == "no_token"


def test_get_current_user_bad_local_token() -> None:
    cred = HTTPAuthorizationCredentials(scheme="Bearer", credentials="bad.token.value")
    with pytest.raises(HTTPException) as exc:
        get_current_user(cred)
    assert exc.value.status_code == 401
    assert exc.value.detail["error"]["code"] == "bad_token"


def test_get_current_user_valid_local_token() -> None:
    token = create_local_token("u123", "test@skillgraph.app", "Test User", "student")
    cred = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)
    user = get_current_user(cred)
    assert user["uid"] == "u123"
    assert user["email"] == "test@skillgraph.app"


def test_get_current_user_firebase_mocked(monkeypatch: pytest.MonkeyPatch) -> None:
    class FakeSettings:
        use_firebase = True
        local_auth_secret = "x"

    monkeypatch.setattr("app.auth.get_settings", lambda: FakeSettings())
    monkeypatch.setattr("app.auth._init_firebase_if_needed", lambda: True)

    with patch("firebase_admin.auth.verify_id_token", return_value={"uid": "fb_1", "email": "fb@example.com"}):
        cred = HTTPAuthorizationCredentials(scheme="Bearer", credentials="fake_firebase_jwt")
        user = get_current_user(cred)
        assert user["uid"] == "fb_1"
