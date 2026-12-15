import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import Spinner from "../ui/Spinner";

interface LocationState {
  from?: { pathname?: string };
}

export function ProtectedRoute() {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Spinner fullscreen label="Verifying your session..." />;
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  // Redirect first-time students (non-officers) to onboarding unless already there
  if (
    profile &&
    !profile.onboarded &&
    profile.role !== "officer" &&
    location.pathname !== "/onboarding"
  ) {
    return <Navigate to="/onboarding" replace />;
  }
  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Spinner fullscreen label="Loading SkillGraph..." />;
  }
  if (!user) {
    return <Outlet />;
  }

  if (profile && !profile.onboarded && profile.role !== "officer") {
    return <Navigate to="/onboarding" replace />;
  }

  const from = (location.state as LocationState | null)?.from?.pathname;
  const target = from && from !== "/login" && from !== "/signup" ? from : "/dashboard";
  return <Navigate to={target} replace />;
}
