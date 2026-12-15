import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./components/layout/AppShell";
import { ProtectedRoute, PublicOnlyRoute } from "./components/layout/ProtectedRoute";
import Analytics from "./pages/Analytics";
import AuthPage from "./pages/AuthPage";
import CareerExplorer from "./pages/CareerExplorer";
import Dashboard from "./pages/Dashboard";
import ForgotPassword from "./pages/ForgotPassword";
import LearningRoadmap from "./pages/LearningRoadmap";
import NotFound from "./pages/NotFound";
import Onboarding from "./pages/Onboarding";
import Projects from "./pages/Projects";
import Settings from "./pages/Settings";

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<AuthPage initialTab="signin" />} />
        <Route path="/signup" element={<AuthPage initialTab="signup" />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/onboarding" element={<Onboarding />} />
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/careers" element={<CareerExplorer />} />
          <Route path="/roadmap" element={<LearningRoadmap />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
