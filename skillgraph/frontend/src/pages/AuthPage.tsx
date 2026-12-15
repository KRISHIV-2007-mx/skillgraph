import { FormEvent, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BarChart3, Eye, EyeOff, Shield, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { ApiError } from "../lib/api";
import { authMessage } from "../lib/authErrors";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface LocationState {
  from?: { pathname?: string };
}

export default function AuthPage({ initialTab = "signin" }: { initialTab?: "signin" | "signup" }) {
  const [tab, setTab] = useState<"signin" | "signup">(initialTab);
  const { signIn, signUp, signInWithGoogle, signInDemo, isFirebaseMode } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  // Separate Sign In state
  const [inEmail, setInEmail] = useState("");
  const [inPassword, setInPassword] = useState("");
  const [showInPw, setShowInPw] = useState(false);

  // Separate Sign Up state
  const [upName, setUpName] = useState("");
  const [upEmail, setUpEmail] = useState("");
  const [upPassword, setUpPassword] = useState("");
  const [upConfirm, setUpConfirm] = useState("");
  const [showUpPw, setShowUpPw] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [existingAccountError, setExistingAccountError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const switchTab = (next: "signin" | "signup") => {
    setTab(next);
    setFieldErrors({});
    setFormError(null);
    setExistingAccountError(false);
    setInPassword("");
    setUpPassword("");
    setUpConfirm("");
  };

  const navigateAfterAuth = (onboarded: boolean, role: string) => {
    const from = (location.state as LocationState | null)?.from?.pathname;
    if (!onboarded && role !== "officer") {
      navigate("/onboarding", { replace: true });
      return;
    }
    const target = from && from !== "/login" && from !== "/signup" ? from : "/dashboard";
    navigate(target, { replace: true });
  };

  const mapAuthError = (err: unknown): string | null => {
    if (err instanceof ApiError) {
      if (err.code === "auth/email-already-in-use") {
        setExistingAccountError(true);
      }
      if (err.status === 0) {
        return "Network problem. Check your connection and try again.";
      }
      if (err.code.startsWith("auth/")) {
        return authMessage(err.code);
      }
      return err.message;
    }
    if (err instanceof TypeError) {
      return "Network problem. Check your connection and try again.";
    }
    const fbErr = err as { code?: string };
    if (fbErr?.code === "auth/email-already-in-use") {
      setExistingAccountError(true);
    }
    return authMessage(fbErr?.code);
  };

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const errs: Record<string, string> = {};
    const trimmed = inEmail.trim().toLowerCase();
    if (!trimmed) {
      errs.inEmail = "Enter your email address.";
    } else if (!EMAIL_RE.test(trimmed)) {
      errs.inEmail = "Enter a valid email address.";
    }
    if (!inPassword) {
      errs.inPassword = "Enter your password.";
    }
    setFieldErrors(errs);
    setFormError(null);
    setExistingAccountError(false);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const prof = await signIn(trimmed, inPassword);
      navigateAfterAuth(prof.onboarded, prof.role);
    } catch (err) {
      const msg = mapAuthError(err);
      setFormError(msg);
      setInPassword("");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUp = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const errs: Record<string, string> = {};
    const trimmed = upEmail.trim().toLowerCase();
    if (!trimmed) {
      errs.upEmail = "Enter your email address.";
    } else if (!EMAIL_RE.test(trimmed)) {
      errs.upEmail = "Enter a valid email address.";
    }
    if (upPassword.length < 8) {
      errs.upPassword = "Password must be at least 8 characters.";
    }
    if (upPassword !== upConfirm) {
      errs.upConfirm = "Passwords do not match.";
    }
    setFieldErrors(errs);
    setFormError(null);
    setExistingAccountError(false);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const prof = await signUp(trimmed, upPassword, upName);
      navigateAfterAuth(prof.onboarded, prof.role);
    } catch (err) {
      const msg = mapAuthError(err);
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    if (submitting) return;
    setFormError(null);
    setExistingAccountError(false);
    setSubmitting(true);
    try {
      const prof = await signInWithGoogle();
      if (prof) {
        navigateAfterAuth(prof.onboarded, prof.role);
      }
    } catch (err) {
      const msg = mapAuthError(err);
      if (msg) setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (role: "student" | "officer") => {
    if (submitting) return;
    setFormError(null);
    setSubmitting(true);
    try {
      const prof = await signInDemo(role);
      showToast(`Signed in as ${prof.display_name}`, "success");
      navigate(role === "officer" ? "/analytics" : "/dashboard", { replace: true });
    } catch (err) {
      setFormError(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left Desktop Illustration Panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 relative overflow-hidden border-r border-white/10">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-white/[0.06] border border-[#E9B44C]/40 flex items-center justify-center">
            <BarChart3 className="h-5 w-5 text-[#E9B44C]" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight text-white">Skill</span>
            <span className="text-xl font-bold tracking-tight text-[#E9B44C]">Graph</span>
          </div>
        </div>

        <div className="max-w-lg space-y-6 my-auto">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E9B44C]/30 bg-[#E9B44C]/10 px-3.5 py-1 text-xs font-medium text-[#F6D27A]">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Powered Career &amp; Skill Gap Analyzer
          </div>
          <h1 className="text-4xl font-bold leading-tight text-white">
            From what you know to what the industry needs.
          </h1>
          <p className="text-base text-[#9A9AA5]">
            Analyze your resume, pinpoint missing prerequisites across target roles, and follow an interactive, data-driven learning roadmap.
          </p>

          {/* Animated Mini Skill Graph Illustration */}
          <div className="glass-card p-6 relative overflow-hidden">
            <svg viewBox="0 0 420 170" className="w-full h-auto" aria-hidden="true">
              <path d="M 55 85 C 120 35, 145 35, 210 40" stroke="#E9B44C" strokeWidth="2" fill="none" className="animate-edge-flow" />
              <path d="M 55 85 C 120 85, 145 85, 210 85" stroke="#E9B44C" strokeWidth="2" fill="none" className="animate-edge-flow" />
              <path d="M 55 85 C 120 135, 145 135, 210 130" stroke="#B3263F" strokeWidth="2" strokeDasharray="5 5" fill="none" />
              <path d="M 250 40 C 300 40, 315 85, 355 85" stroke="#E9B44C" strokeWidth="2" fill="none" />
              <path d="M 250 85 L 355 85" stroke="#E9B44C" strokeWidth="2" fill="none" />
              <path d="M 250 130 C 300 130, 315 85, 355 85" stroke="#B3263F" strokeWidth="2" strokeDasharray="5 5" fill="none" />

              <circle cx="48" cy="85" r="24" fill="#14141A" stroke="#E9B44C" strokeWidth="2.5" />
              <text x="48" y="89" textAnchor="middle" fill="#F4F4F6" fontSize="11" fontWeight="600">You</text>

              <rect x="168" y="25" width="96" height="28" rx="14" fill="#14141A" stroke="#22C55E" strokeWidth="1.5" />
              <text x="216" y="43" textAnchor="middle" fill="#F4F4F6" fontSize="11">Python 85%</text>

              <rect x="168" y="71" width="96" height="28" rx="14" fill="#14141A" stroke="#F59E0B" strokeWidth="1.5" />
              <text x="216" y="89" textAnchor="middle" fill="#F4F4F6" fontSize="11">Linux 30%</text>

              <rect x="168" y="116" width="96" height="28" rx="14" fill="#14141A" stroke="#EF4444" strokeWidth="1.5" />
              <text x="216" y="134" textAnchor="middle" fill="#F4F4F6" fontSize="11">SIEM 10%</text>

              <circle cx="368" cy="85" r="30" fill="#14141A" stroke="#F6D27A" strokeWidth="2.5" />
              <text x="368" y="82" textAnchor="middle" fill="#F6D27A" fontSize="10" fontWeight="700">ROLE</text>
              <text x="368" y="96" textAnchor="middle" fill="#F4F4F6" fontSize="10">92% Fit</text>
            </svg>
          </div>
        </div>

        <p className="text-xs text-[#9A9AA5]">
          Readiness estimates are for career guidance and structured learning, not formal industry assessments.
        </p>
      </div>

      {/* Right Auth Card */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card w-full max-w-md p-7 sm:p-8 space-y-6"
        >
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 lg:hidden mb-2">
              <BarChart3 className="h-6 w-6 text-[#E9B44C]" />
              <span className="text-xl font-bold text-white">
                Skill<span className="text-[#E9B44C]">Graph</span>
              </span>
            </div>
            <h2 className="text-2xl font-semibold text-white">
              {tab === "signin" ? "Welcome back" : "Create your account"}
            </h2>
            <p className="text-xs text-[#9A9AA5]">From what you know to what the industry needs.</p>
          </div>

          {/* Mode Tabs */}
          <div role="tablist" className="grid grid-cols-2 rounded-full bg-white/[0.04] p-1 border border-white/10">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "signin"}
              onClick={() => switchTab("signin")}
              className={`rounded-full py-2 text-xs font-semibold transition ${
                tab === "signin" ? "gold-gradient text-[#0B0B0F]" : "text-[#9A9AA5] hover:text-white"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "signup"}
              onClick={() => switchTab("signup")}
              className={`rounded-full py-2 text-xs font-semibold transition ${
                tab === "signup" ? "gold-gradient text-[#0B0B0F]" : "text-[#9A9AA5] hover:text-white"
              }`}
            >
              Create account
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={handleGoogle}
            disabled={submitting}
          >
            <Shield className="h-4 w-4 text-[#E9B44C]" />
            Continue with Google
          </Button>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-xs text-[#9A9AA5]">or</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-3.5 py-2.5 text-xs text-[#FCA5A5] space-y-1"
            >
              <p>{formError}</p>
              {existingAccountError && (
                <button
                  type="button"
                  onClick={() => {
                    setInEmail(upEmail);
                    switchTab("signin");
                  }}
                  className="underline font-semibold text-[#F6D27A] hover:text-white"
                >
                  Switch to Sign in
                </button>
              )}
            </div>
          )}

          {tab === "signin" ? (
            <form onSubmit={handleSignIn} noValidate className="space-y-4">
              <Input
                label="Email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@college.edu"
                value={inEmail}
                onChange={(e) => setInEmail(e.target.value)}
                error={fieldErrors.inEmail}
              />

              <div className="relative">
                <Input
                  label="Password"
                  name="password"
                  type={showInPw ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={inPassword}
                  onChange={(e) => setInPassword(e.target.value)}
                  error={fieldErrors.inPassword}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowInPw((v) => !v)}
                  aria-label={showInPw ? "Hide password" : "Show password"}
                  className="absolute right-3 top-8 text-[#9A9AA5] hover:text-white"
                >
                  {showInPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <div className="flex justify-end">
                <Link to="/forgot-password" className="text-xs text-[#E9B44C] hover:text-[#F6D27A]">
                  Forgot password?
                </Link>
              </div>

              <Button type="submit" loading={submitting} className="w-full">
                Sign in
              </Button>
            </form>
          ) : (
            <form onSubmit={handleSignUp} noValidate className="space-y-4">
              <Input
                label="Full Name"
                name="displayName"
                type="text"
                autoComplete="name"
                placeholder="Krishiv M"
                value={upName}
                onChange={(e) => setUpName(e.target.value)}
              />

              <Input
                label="Email"
                name="signupEmail"
                type="email"
                autoComplete="email"
                placeholder="you@college.edu"
                value={upEmail}
                onChange={(e) => setUpEmail(e.target.value)}
                error={fieldErrors.upEmail}
              />

              <div className="relative">
                <Input
                  label="Password (min 8 characters)"
                  name="newPassword"
                  type={showUpPw ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Create a strong password"
                  value={upPassword}
                  onChange={(e) => setUpPassword(e.target.value)}
                  error={fieldErrors.upPassword}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowUpPw((v) => !v)}
                  aria-label={showUpPw ? "Hide password" : "Show password"}
                  className="absolute right-3 top-8 text-[#9A9AA5] hover:text-white"
                >
                  {showUpPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <Input
                label="Confirm Password"
                name="confirmPassword"
                type={showUpPw ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Repeat your password"
                value={upConfirm}
                onChange={(e) => setUpConfirm(e.target.value)}
                error={fieldErrors.upConfirm}
              />

              <Button type="submit" loading={submitting} className="w-full">
                Create account
              </Button>
            </form>
          )}

          {!isFirebaseMode && (
            <div className="pt-3 border-t border-white/10 space-y-2">
              <p className="text-[11px] text-center text-[#9A9AA5]">
                Local Dev Mode active (Firebase env not set) — quick demo sign-in:
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submitting}
                  onClick={() => handleDemo("student")}
                >
                  Demo Student (Krishiv)
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submitting}
                  onClick={() => handleDemo("officer")}
                >
                  Demo Officer
                </Button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
