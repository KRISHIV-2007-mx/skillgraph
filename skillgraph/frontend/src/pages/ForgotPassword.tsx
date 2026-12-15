import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, MailCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { authMessage } from "../lib/authErrors";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPassword() {
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const trimmed = email.trim().toLowerCase();
    if (!EMAIL_RE.test(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await sendPasswordReset(trimmed);
      setSent(true);
    } catch (err) {
      const fbErr = err as { code?: string };
      setError(authMessage(fbErr?.code));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="glass-card w-full max-w-md p-8 space-y-6">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-xs text-[#9A9AA5] hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign in
        </Link>

        {sent ? (
          <div className="space-y-4 text-center">
            <div className="mx-auto h-12 w-12 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/40 flex items-center justify-center">
              <MailCheck className="h-6 w-6 text-[#22C55E]" />
            </div>
            <h1 className="text-xl font-semibold text-white">Check your inbox</h1>
            <p className="text-sm text-[#9A9AA5]">
              If an account exists for <span className="text-white">{email}</span>, we&apos;ve sent password reset instructions.
            </p>
            <Link to="/login" className="block">
              <Button className="w-full">Return to Sign in</Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <h1 className="text-2xl font-semibold text-white">Reset password</h1>
            <p className="text-xs text-[#9A9AA5]">
              Enter your registered email address and we&apos;ll send a reset link.
            </p>
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@college.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={error ?? undefined}
            />
            <Button type="submit" loading={submitting} className="w-full">
              Send reset link
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
