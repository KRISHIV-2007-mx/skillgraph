import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { authMessage } from "../lib/authErrors";
import AuthPage from "../pages/AuthPage";
import { ToastProvider } from "../context/ToastContext";

const mockSignIn = vi.fn();
const mockSignUp = vi.fn();
const mockGoogle = vi.fn();
const mockDemo = vi.fn();

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({
    user: null,
    profile: null,
    loading: false,
    isFirebaseMode: false,
    signIn: mockSignIn,
    signUp: mockSignUp,
    signInWithGoogle: mockGoogle,
    signInDemo: mockDemo,
    sendPasswordReset: vi.fn(),
    signOut: vi.fn(),
    refreshProfile: vi.fn(),
    setProfile: vi.fn(),
  }),
}));

function renderAuth(initialTab: "signin" | "signup" = "signin") {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <AuthPage initialTab={initialTab} />
      </ToastProvider>
    </MemoryRouter>
  );
}

describe("authErrors", () => {
  it("maps Firebase error codes to user-friendly non-enumerating messages", () => {
    expect(authMessage("auth/invalid-credential")).toBe("Incorrect email or password.");
    expect(authMessage("auth/wrong-password")).toBe("Incorrect email or password.");
    expect(authMessage("auth/user-not-found")).toBe("Incorrect email or password.");
    expect(authMessage("auth/email-already-in-use")).toContain("already exists");
    expect(authMessage("auth/weak-password")).toContain("at least 8 characters");
    expect(authMessage("auth/network-request-failed")).toContain("Network problem");
    expect(authMessage("auth/popup-closed-by-user")).toBeNull();
  });
});

describe("AuthPage", () => {
  it("shows inline validation errors without calling signIn for invalid inputs", async () => {
    mockSignIn.mockReset();
    renderAuth("signin");
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /^Sign in$/i }));
    expect(await screen.findByText("Enter your email address.")).toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it("resets errors and validates signup passwords when switching tabs", async () => {
    renderAuth("signin");
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /^Sign in$/i }));
    expect(await screen.findByText("Enter your email address.")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Create account/i }));
    expect(screen.queryByText("Enter your email address.")).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/^Email$/i), "new@college.edu");
    await user.type(screen.getByLabelText(/Password \(min 8 characters\)/i), "short");
    await user.type(screen.getByLabelText(/Confirm Password/i), "different");
    await user.click(screen.getByRole("button", { name: /^Create account$/i }));

    expect(await screen.findByText("Password must be at least 8 characters.")).toBeInTheDocument();
    expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();
  });

  it("disables submit button while submitting to prevent double submit", async () => {
    let resolvePromise: (val: unknown) => void = () => {};
    mockSignIn.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePromise = resolve;
        })
    );

    renderAuth("signin");
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/^Email$/i), "demo@skillgraph.app");
    await user.type(screen.getByLabelText(/^Password$/i), "SkillGraph123!");
    const submitBtn = screen.getByRole("button", { name: /^Sign in$/i });

    await user.click(submitBtn);
    await waitFor(() => expect(submitBtn).toBeDisabled());
    expect(mockSignIn).toHaveBeenCalledTimes(1);

    resolvePromise({ onboarded: true, role: "student" });
  });
});
