import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  updateProfile as fbUpdateProfile,
  User,
} from "firebase/auth";
import { api, ApiError, configureApiAuth } from "../lib/api";
import { auth, isFirebaseConfigured } from "../lib/firebase";
import { UserProfile } from "../types";
import { useToast } from "./ToastContext";

export interface AuthUser {
  uid: string;
  email: string;
  displayName: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  profile: UserProfile | null;
  loading: boolean;
  isFirebaseMode: boolean;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signUp: (email: string, password: string, displayName?: string) => Promise<UserProfile>;
  signInWithGoogle: () => Promise<UserProfile | null>;
  signInDemo: (role?: "student" | "officer") => Promise<UserProfile>;
  sendPasswordReset: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<UserProfile | null>;
  setProfile: (p: UserProfile | null) => void;
}

const SESSION_KEY = "skillgraph_local_session";

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  loading: true,
  isFirebaseMode: isFirebaseConfigured,
  signIn: async () => {
    throw new Error("AuthProvider not mounted");
  },
  signUp: async () => {
    throw new Error("AuthProvider not mounted");
  },
  signInWithGoogle: async () => null,
  signInDemo: async () => {
    throw new Error("AuthProvider not mounted");
  },
  sendPasswordReset: async () => {},
  signOut: async () => {},
  refreshProfile: async () => null,
  setProfile: () => {},
});

export const useAuth = () => useContext(AuthContext);

function mapFirebaseUser(u: User): AuthUser {
  return {
    uid: u.uid,
    email: u.email ?? "",
    displayName: u.displayName ?? u.email?.split("@")[0] ?? "Student",
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const localTokenRef = useRef<string | null>(
    typeof window !== "undefined" ? sessionStorage.getItem(SESSION_KEY) : null
  );
  const signingOutRef = useRef(false);
  const { showToast } = useToast();

  const clearLocalSession = useCallback(() => {
    localTokenRef.current = null;
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(SESSION_KEY);
    }
  }, []);

  const signOut = useCallback(async () => {
    if (signingOutRef.current) return;
    signingOutRef.current = true;
    try {
      if (isFirebaseConfigured && auth) {
        await fbSignOut(auth);
      }
      clearLocalSession();
      setUser(null);
      setProfile(null);
    } finally {
      signingOutRef.current = false;
    }
  }, [clearLocalSession]);

  const handleUnauthorized = useCallback(() => {
    if (signingOutRef.current) return;
    showToast("Session expired. Sign in again.", "error");
    void signOut();
  }, [showToast, signOut]);

  useEffect(() => {
    configureApiAuth(() => localTokenGetter(), handleUnauthorized);
    function localTokenGetter(): string | null {
      return localTokenRef.current;
    }
  }, [handleUnauthorized]);

  const refreshProfile = useCallback(async (): Promise<UserProfile | null> => {
    try {
      const me = await api.getMe();
      setProfile(me);
      setUser({ uid: me.uid, email: me.email, displayName: me.display_name });
      return me;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      return onAuthStateChanged(auth, async (fbUser) => {
        if (fbUser) {
          setUser(mapFirebaseUser(fbUser));
          try {
            const me = await api.getMe();
            setProfile(me);
          } catch {
            setProfile(null);
          }
        } else {
          setUser(null);
          setProfile(null);
        }
        setLoading(false);
      });
    }

    // Local dev auth bootstrap
    const existingToken = localTokenRef.current;
    if (!existingToken) {
      setLoading(false);
      return;
    }
    void (async () => {
      try {
        const me = await api.getMe();
        setUser({ uid: me.uid, email: me.email, displayName: me.display_name });
        setProfile(me);
      } catch {
        clearLocalSession();
        setUser(null);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [clearLocalSession]);

  const setLocalSession = (token: string, prof: UserProfile): UserProfile => {
    localTokenRef.current = token;
    if (typeof window !== "undefined") {
      sessionStorage.setItem(SESSION_KEY, token);
    }
    setUser({ uid: prof.uid, email: prof.email, displayName: prof.display_name });
    setProfile(prof);
    return prof;
  };

  const signIn = async (email: string, password: string): Promise<UserProfile> => {
    const cleanEmail = email.trim().toLowerCase();
    if (isFirebaseConfigured && auth) {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      setUser(mapFirebaseUser(cred.user));
      const me = await api.getMe();
      setProfile(me);
      return me;
    }
    const res = await api.localLogin({ email: cleanEmail, password });
    return setLocalSession(res.token, res.user);
  };

  const signUp = async (email: string, password: string, displayName?: string): Promise<UserProfile> => {
    const cleanEmail = email.trim().toLowerCase();
    if (isFirebaseConfigured && auth) {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      if (displayName?.trim()) {
        await fbUpdateProfile(cred.user, { displayName: displayName.trim() });
      }
      setUser(mapFirebaseUser(cred.user));
      const me = await api.getMe();
      setProfile(me);
      return me;
    }
    const res = await api.localSignup({
      email: cleanEmail,
      password,
      display_name: displayName?.trim() || undefined,
    });
    return setLocalSession(res.token, res.user);
  };

  const signInWithGoogle = async (): Promise<UserProfile | null> => {
    if (isFirebaseConfigured && auth) {
      const provider = new GoogleAuthProvider();
      try {
        const cred = await signInWithPopup(auth, provider);
        setUser(mapFirebaseUser(cred.user));
        const me = await api.getMe();
        setProfile(me);
        return me;
      } catch (err) {
        const fbErr = err as { code?: string };
        if (fbErr?.code === "auth/popup-blocked") {
          await signInWithRedirect(auth, provider);
          return null;
        }
        throw err;
      }
    }
    // Local dev mode Google button signs into the seeded Krishiv M student account
    const res = await api.localDemoLogin("student");
    return setLocalSession(res.token, res.user);
  };

  const signInDemo = async (role: "student" | "officer" = "student"): Promise<UserProfile> => {
    if (isFirebaseConfigured) {
      throw new ApiError(400, "disabled", "Demo quick-login is only enabled in local dev mode.");
    }
    const res = await api.localDemoLogin(role);
    return setLocalSession(res.token, res.user);
  };

  const sendPasswordReset = async (email: string): Promise<void> => {
    const cleanEmail = email.trim().toLowerCase();
    if (isFirebaseConfigured && auth) {
      await sendPasswordResetEmail(auth, cleanEmail);
      return;
    }
    await api.localForgotPassword(cleanEmail);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isFirebaseMode: isFirebaseConfigured,
        signIn,
        signUp,
        signInWithGoogle,
        signInDemo,
        sendPasswordReset,
        signOut,
        refreshProfile,
        setProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
