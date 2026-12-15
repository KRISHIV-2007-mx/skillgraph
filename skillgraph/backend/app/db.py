from __future__ import annotations

import json
import threading
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from app.config import get_settings

LOCAL_DB_PATH = Path(__file__).resolve().parent / "data" / "local_db.json"
_LOCK = threading.Lock()


class LocalStore:
    """Thread-safe file-backed store mirroring the Firestore document layout."""

    def __init__(self, path: Path = LOCAL_DB_PATH) -> None:
        self.path = path
        self.path.parent.mkdir(parents=True, exist_ok=True)
        if not self.path.exists():
            self._write({"users": {}, "auth_accounts": {}})

    def _read(self) -> dict[str, Any]:
        with _LOCK:
            if not self.path.exists():
                return {"users": {}, "auth_accounts": {}}
            with self.path.open("r", encoding="utf-8") as f:
                return json.load(f)

    def _write(self, data: dict[str, Any]) -> None:
        with _LOCK:
            with self.path.open("w", encoding="utf-8") as f:
                json.dump(data, f, indent=2)

    def get_user(self, uid: str) -> dict[str, Any] | None:
        data = self._read()
        user_entry = data.get("users", {}).get(uid)
        return user_entry.get("profile") if user_entry else None

    def set_user(self, uid: str, profile: dict[str, Any]) -> None:
        data = self._read()
        users = data.setdefault("users", {})
        entry = users.setdefault(uid, {"analyses": [], "roadmap": None, "progress": {}})
        entry["profile"] = profile
        self._write(data)

    def delete_user(self, uid: str) -> None:
        data = self._read()
        data.get("users", {}).pop(uid, None)
        accounts = data.get("auth_accounts", {})
        to_remove = [email for email, acc in accounts.items() if acc.get("uid") == uid]
        for email in to_remove:
            accounts.pop(email, None)
        self._write(data)

    def save_analysis(self, uid: str, analysis: dict[str, Any]) -> None:
        data = self._read()
        users = data.setdefault("users", {})
        entry = users.setdefault(uid, {"analyses": [], "roadmap": None, "progress": {}})
        entry.setdefault("analyses", []).append(analysis)
        self._write(data)

    def get_latest_analysis(self, uid: str) -> dict[str, Any] | None:
        data = self._read()
        analyses = data.get("users", {}).get(uid, {}).get("analyses", [])
        return analyses[-1] if analyses else None

    def save_roadmap(self, uid: str, roadmap: dict[str, Any]) -> None:
        data = self._read()
        users = data.setdefault("users", {})
        entry = users.setdefault(uid, {"analyses": [], "roadmap": None, "progress": {}})
        entry["roadmap"] = roadmap
        self._write(data)

    def get_roadmap(self, uid: str) -> dict[str, Any] | None:
        data = self._read()
        return data.get("users", {}).get(uid, {}).get("roadmap")

    def save_progress(self, uid: str, date_str: str, payload: dict[str, Any]) -> None:
        data = self._read()
        users = data.setdefault("users", {})
        entry = users.setdefault(uid, {"analyses": [], "roadmap": None, "progress": {}})
        entry.setdefault("progress", {})[date_str] = payload
        self._write(data)

    def get_progress_history(self, uid: str) -> list[dict[str, Any]]:
        data = self._read()
        prog = data.get("users", {}).get(uid, {}).get("progress", {})
        return [
            {"date": d, **vals}
            for d, vals in sorted(prog.items(), key=lambda item: item[0])
        ]

    def list_all_users(self) -> list[dict[str, Any]]:
        data = self._read()
        return [
            entry["profile"]
            for entry in data.get("users", {}).values()
            if entry.get("profile")
        ]

    # Local dev auth account helpers
    def get_auth_account(self, email: str) -> dict[str, Any] | None:
        data = self._read()
        return data.get("auth_accounts", {}).get(email.lower().strip())

    def set_auth_account(self, email: str, account: dict[str, Any]) -> None:
        data = self._read()
        data.setdefault("auth_accounts", {})[email.lower().strip()] = account
        self._write(data)


class FirestoreStore:
    """Cloud Firestore adapter implementing the same interface as LocalStore."""

    def __init__(self) -> None:
        import firebase_admin
        from firebase_admin import firestore

        if not firebase_admin._apps:
            firebase_admin.initialize_app()
        self.client = firestore.client()

    def get_user(self, uid: str) -> dict[str, Any] | None:
        doc = self.client.collection("users").document(uid).get()
        return doc.to_dict() if doc.exists else None

    def set_user(self, uid: str, profile: dict[str, Any]) -> None:
        self.client.collection("users").document(uid).set(profile, merge=True)

    def delete_user(self, uid: str) -> None:
        user_ref = self.client.collection("users").document(uid)
        for sub in ("analyses", "roadmaps", "progress"):
            for d in user_ref.collection(sub).stream():
                d.reference.delete()
        user_ref.delete()

    def save_analysis(self, uid: str, analysis: dict[str, Any]) -> None:
        ts = datetime.now(UTC).strftime("%Y%m%d%H%M%S%f")
        (
            self.client.collection("users")
            .document(uid)
            .collection("analyses")
            .document(ts)
            .set(analysis)
        )

    def get_latest_analysis(self, uid: str) -> dict[str, Any] | None:
        from firebase_admin import firestore

        docs = (
            self.client.collection("users")
            .document(uid)
            .collection("analyses")
            .order_by("generated_at", direction=firestore.Query.DESCENDING)
            .limit(1)
            .stream()
        )
        for d in docs:
            return d.to_dict()
        return None

    def save_roadmap(self, uid: str, roadmap: dict[str, Any]) -> None:
        (
            self.client.collection("users")
            .document(uid)
            .collection("roadmaps")
            .document("current")
            .set(roadmap)
        )

    def get_roadmap(self, uid: str) -> dict[str, Any] | None:
        doc = (
            self.client.collection("users")
            .document(uid)
            .collection("roadmaps")
            .document("current")
            .get()
        )
        return doc.to_dict() if doc.exists else None

    def save_progress(self, uid: str, date_str: str, payload: dict[str, Any]) -> None:
        (
            self.client.collection("users")
            .document(uid)
            .collection("progress")
            .document(date_str)
            .set(payload, merge=True)
        )

    def get_progress_history(self, uid: str) -> list[dict[str, Any]]:
        docs = (
            self.client.collection("users")
            .document(uid)
            .collection("progress")
            .stream()
        )
        items = [{"date": d.id, **d.to_dict()} for d in docs]
        return sorted(items, key=lambda x: x["date"])

    def list_all_users(self) -> list[dict[str, Any]]:
        return [d.to_dict() for d in self.client.collection("users").stream()]


_local_store: LocalStore | None = None
_firestore_store: FirestoreStore | None = None


def get_store() -> LocalStore | FirestoreStore:
    global _local_store, _firestore_store
    settings = get_settings()
    if settings.use_firebase:
        if _firestore_store is None:
            _firestore_store = FirestoreStore()
        return _firestore_store
    if _local_store is None:
        _local_store = LocalStore()
    return _local_store
