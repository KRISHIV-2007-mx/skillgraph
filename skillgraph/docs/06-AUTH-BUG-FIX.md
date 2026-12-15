# 06 – Sign-in / Login page: bug fix spec

## Context
The deployed prototype's sign-in / login page has a bug. The exact symptom was not captured in this kit
(the screenshot supplied was the dashboard, and the preview URL is only viewable on arena.ai).
**Step 0 for Claude Code: reproduce the bug first.** Ask the developer for the exact symptom if you cannot
reproduce it, then work through the checklist below, which covers the causes that most often break
sign-in pages in React + Firebase + FastAPI apps.

## Step 0 – Reproduce
1. Run the frontend and open /login. Open DevTools console and network tab.
2. Try: wrong password, unknown email, empty fields, valid login, Google sign-in, refresh after login, sign out then back button.
3. Write what fails to `docs/DECISIONS.md` under "Auth bug diagnosis", then fix.

## Likely causes checklist (check each, fix what applies)
1. **Sign in and sign up share one form/state.** Switching tabs leaves stale values, errors, or calls the wrong
   function (e.g. "Sign in" button calls `createUserWithEmailAndPassword`). Use separate handlers and reset state on tab change.
2. **Navigation before auth state is ready.** Redirecting right after `signIn` reads `currentUser` as null.
   Fix: wait on `onAuthStateChanged` via `AuthContext` with a `loading` flag; `ProtectedRoute` shows a spinner while `loading`, never redirects early.
3. **Redirect loop** between /login and /dashboard. Public-only routes must redirect when `user` exists and `loading` is false; protected routes redirect only when `user` is null and `loading` is false.
4. **Page reload logs the user out.** Set `setPersistence(auth, browserLocalPersistence)` (default on web) and never clear auth on mount.
5. **Google sign-in fails or popup blocked.** Use `signInWithPopup` on click only; fall back to `signInWithRedirect` on `auth/popup-blocked`; handle `auth/popup-closed-by-user` silently.
6. **`auth/unauthorized-domain`.** Add the deployed domain (Cloud Run URL, Firebase Hosting domain, any custom domain, localhost) in Firebase Console -> Authentication -> Settings -> Authorized domains.
7. **Raw Firebase error text shown** ("Firebase: Error (auth/invalid-credential)"). Map codes to friendly messages (table below).
8. **Double submit / no loading state.** Disable the button and show a spinner during the request.
9. **Backend rejects the token** (401 after valid login): token not attached, expired token cached, or backend not initialised with the same Firebase project. Use `await user.getIdToken()` per request (SDK refreshes automatically), and `firebase_admin.initialize_app()` with the correct project ID.
10. **CORS blocking API calls** from the frontend origin. Configure `CORSMiddleware` with explicit origins from env `CORS_ORIGINS`, allow `Authorization` header, methods, and handle OPTIONS.
11. **Profile doc missing after sign-up**, causing a blank dashboard. `/api/me` must create the profile if absent; onboarding redirect when `onboarded == false`.
12. **Environment variables undefined in production** (`VITE_FIREBASE_*` missing at build time). Validate at startup and show a clear config error screen, not a blank page.
13. **Password field issues:** no show/hide toggle, `autoComplete` attributes missing (`email`, `current-password`, `new-password`), Enter key does not submit (use a real `<form onSubmit>`).
14. **Email not trimmed/lowercased**, causing "wrong password" for valid users.

## Required behaviour (acceptance criteria)
| # | Scenario | Expected |
|---|---|---|
| A1 | Valid email + password on Sign in | Redirect to /dashboard (or /onboarding if not onboarded) within 2s, no flash of login page |
| A2 | Wrong password | Inline error "Incorrect email or password." Fields keep email, clear password |
| A3 | Unknown email | Same message as A2 (do not reveal whether the account exists) |
| A4 | Empty / invalid email | Inline field errors before any network call |
| A5 | Sign up with new email, password >= 8 chars, with confirm match | Account created, profile created, redirect to /onboarding |
| A6 | Sign up with existing email | "An account with this email already exists. Try signing in." with a link switching to Sign in |
| A7 | Weak password (< 8 chars) | Inline error with requirement hint |
| A8 | Google sign-in | Works on first and repeat use; new users go to /onboarding |
| A9 | Refresh on /dashboard while signed in | Stays signed in, spinner then dashboard |
| A10 | Visit /dashboard signed out | Redirect to /login, then back to /dashboard after login (preserve `from` location) |
| A11 | Visit /login while signed in | Redirect to /dashboard |
| A12 | Sign out | Returns to /login; back button does not reveal protected data |
| A13 | Forgot password | Sends reset email, shows neutral confirmation |
| A14 | Network offline during submit | "Network problem. Check your connection and try again." button re-enabled |
| A15 | Rapid double-click on submit | Only one request is sent |
| A16 | API call right after login | Succeeds with 200 (token attached) |

## Error code map
| Firebase code | Message |
|---|---|
| auth/invalid-credential, auth/wrong-password, auth/user-not-found | Incorrect email or password. |
| auth/invalid-email | Enter a valid email address. |
| auth/email-already-in-use | An account with this email already exists. Try signing in. |
| auth/weak-password | Password must be at least 8 characters. |
| auth/too-many-requests | Too many attempts. Wait a few minutes or reset your password. |
| auth/network-request-failed | Network problem. Check your connection and try again. |
| auth/popup-closed-by-user | (no message) |
| auth/popup-blocked | Allow pop-ups for this site, or we will redirect you to Google. |
| auth/unauthorized-domain | This domain is not authorised for sign-in. (Developer: add it in Firebase Authorized domains.) |
| default | Something went wrong. Please try again. |

## Reference implementation (adapt, do not copy blindly)

### frontend/src/context/AuthContext.tsx
```tsx
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { onAuthStateChanged, User, signOut as fbSignOut } from "firebase/auth";
import { auth } from "../lib/firebase";

type Ctx = { user: User | null; loading: boolean; signOut: () => Promise<void> };
const AuthCtx = createContext<Ctx>({ user: null, loading: true, signOut: async () => {} });
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => onAuthStateChanged(auth, (u) => { setUser(u); setLoading(false); }), []);
  return <AuthCtx.Provider value={{ user, loading, signOut: () => fbSignOut(auth) }}>{children}</AuthCtx.Provider>;
}
```

### ProtectedRoute / PublicOnlyRoute
```tsx
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import Spinner from "../ui/Spinner";

export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner fullscreen />;
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: location }} />;
}
export function PublicOnlyRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner fullscreen />;
  const to = (location.state as any)?.from?.pathname ?? "/dashboard";
  return user ? <Navigate to={to} replace /> : <Outlet />;
}
```

### Error mapper (frontend/src/lib/authErrors.ts)
```ts
export function authMessage(code?: string): string | null {
  switch (code) {
    case "auth/invalid-credential": case "auth/wrong-password": case "auth/user-not-found":
      return "Incorrect email or password.";
    case "auth/invalid-email": return "Enter a valid email address.";
    case "auth/email-already-in-use": return "An account with this email already exists. Try signing in.";
    case "auth/weak-password": return "Password must be at least 8 characters.";
    case "auth/too-many-requests": return "Too many attempts. Wait a few minutes or reset your password.";
    case "auth/network-request-failed": return "Network problem. Check your connection and try again.";
    case "auth/popup-closed-by-user": case "auth/cancelled-popup-request": return null;
    case "auth/unauthorized-domain": return "This domain is not authorised for sign-in.";
    default: return "Something went wrong. Please try again.";
  }
}
```

### Backend token verification (backend/app/auth.py)
```python
import firebase_admin
from firebase_admin import auth as fb_auth
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

if not firebase_admin._apps:
    firebase_admin.initialize_app()   # uses GOOGLE_APPLICATION_CREDENTIALS or Cloud Run service account

bearer = HTTPBearer(auto_error=False)

def get_current_user(cred: HTTPAuthorizationCredentials | None = Depends(bearer)) -> dict:
    if cred is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail={"error": {"code": "no_token", "message": "Sign in required."}})
    try:
        return fb_auth.verify_id_token(cred.credentials, check_revoked=False)
    except Exception:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail={"error": {"code": "bad_token", "message": "Session expired. Sign in again."}})
```

### Frontend API client must
- get a fresh token with `await auth.currentUser?.getIdToken()` for every request,
- on 401, call `signOut()` once and redirect to /login with a toast "Session expired".

## Tests to add
- Vitest + React Testing Library for the auth form: validation, error mapping, disabled-while-submitting, tab switching resets state.
- Playwright (optional) for A1, A2, A9, A10, A12 against the Firebase Auth emulator (`firebase emulators:start --only auth`).
- Pytest for `get_current_user` (missing token, bad token, valid token mocked).

## Done when
All acceptance criteria A1-A16 pass and the bug diagnosis note is written in docs/DECISIONS.md.
