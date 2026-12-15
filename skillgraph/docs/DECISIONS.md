# Architectural & Auth Decisions

## Auth bug diagnosis (docs/06-AUTH-BUG-FIX.md)
Built directly against the 16 acceptance criteria (A1–A16) and checklist in `docs/06-AUTH-BUG-FIX.md`:
1. Separate Sign In and Create Account handlers with full state/error reset on tab switch.
2. `AuthContext` resolves `onAuthStateChanged` before rendering protected or public-only routes (`loading` spinner prevents early redirects and login-to-dashboard redirect loops).
3. `ProtectedRoute` preserves `state={{ from: location }}` so signing in returns to the intended protected URL.
4. Browser persistence enabled (`browserLocalPersistence`) and never cleared on mount.
5. Google sign-in handles `auth/popup-blocked` fallback to `signInWithRedirect` and silently ignores `auth/popup-closed-by-user`.
6. Raw Firebase errors are mapped via `authMessage(code)` to friendly, non-enumerating messages (unknown email and wrong password share `"Incorrect email or password."`).
7. Forms use real `<form onSubmit>`, trim/lowercase email, provide password visibility toggle, `autoComplete` attributes, and disable submit buttons during async calls to prevent double-submit.
8. Backend `get_current_user` returns structured `401` `{ "error": { "code": ..., "message": ... } }`, and the single `api.ts` client attaches a fresh token per request and triggers a single `signOut` + `"Session expired"` redirect on `401`.

## Local Demo / Offline Support
- **Backend storage**: Uses Cloud Firestore when `GOOGLE_CLOUD_PROJECT` is configured and Firebase Admin initializes with GCP credentials; otherwise automatically uses a file-backed local JSON store (`backend/app/data/local_db.json`) mirroring the exact Firestore collection hierarchy (`users/{uid}`, `analyses`, `roadmaps/current`, `progress`).
- **Auth in unconfigured local environments**: When `VITE_FIREBASE_API_KEY` is omitted, the app runs in **Local Dev Auth Mode** backed by `/api/auth/local/*` endpoints (with httpOnly session cookie + in-memory token / header) and provides one-click Demo Student (`demo@skillgraph.app` / Krishiv M) and Demo Officer logins alongside full email/password sign-up, sign-in, and forgot-password flows. When `VITE_FIREBASE_*` env vars are provided, Firebase Auth SDK is used exclusively.
- **AI Gemini fallback**: `gemini.py` calls `google-genai` (Vertex AI) with a 20s timeout and strict Pydantic JSON validation (1 retry on malformed JSON), automatically falling back to deterministic keyword/template logic when `AI_ENABLED=false` or credentials are absent.
