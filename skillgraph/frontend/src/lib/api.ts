import { auth, isFirebaseConfigured } from "./firebase";
import {
  AnalysisResponse,
  CareerRole,
  CohortAnalyticsResponse,
  DictionarySkill,
  Education,
  ProjectItem,
  ResumeUploadResponse,
  RoadmapResponse,
  StudentAnalyticsResponse,
  UserProfile,
} from "../types";

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "";

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let localTokenGetter: () => string | null = () => null;
let unauthorizedHandler: (() => void) | null = null;

export function configureApiAuth(
  getLocalToken: () => string | null,
  onUnauthorized: () => void
): void {
  localTokenGetter = getLocalToken;
  unauthorizedHandler = onUnauthorized;
}

async function getToken(): Promise<string | null> {
  if (isFirebaseConfigured && auth?.currentUser) {
    return await auth.currentUser.getIdToken();
  }
  return localTokenGetter();
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  skipAuth = false
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let sentToken: string | null = null;
  if (!skipAuth) {
    sentToken = await getToken();
    if (sentToken) {
      headers.set("Authorization", `Bearer ${sentToken}`);
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let code = "request_failed";
    let message = "Something went wrong. Please try again.";
    try {
      const payload = (await res.json()) as { error?: { code?: string; message?: string } };
      if (payload?.error) {
        code = payload.error.code ?? code;
        message = payload.error.message ?? message;
      }
    } catch {
      // ignore non-json error bodies
    }
    if (res.status === 401 && !skipAuth && sentToken && unauthorizedHandler) {
      unauthorizedHandler();
    }
    throw new ApiError(res.status, code, message);
  }

  return (await res.json()) as T;
}

export interface LocalAuthPayload {
  token: string;
  user: UserProfile;
}

export const api = {
  // Local dev auth endpoints (only active when Firebase env vars are unset)
  localSignup: (body: { email: string; password: string; display_name?: string; role?: "student" | "officer" }) =>
    request<LocalAuthPayload>("/api/auth/local/signup", { method: "POST", body: JSON.stringify(body) }, true),

  localLogin: (body: { email: string; password: string }) =>
    request<LocalAuthPayload>("/api/auth/local/login", { method: "POST", body: JSON.stringify(body) }, true),

  localDemoLogin: (role: "student" | "officer" = "student") =>
    request<LocalAuthPayload>("/api/auth/local/demo", { method: "POST", body: JSON.stringify({ role }) }, true),

  localForgotPassword: (email: string) =>
    request<{ status: string; message: string }>(
      "/api/auth/local/forgot-password",
      { method: "POST", body: JSON.stringify({ email }) },
      true
    ),

  // Core protected endpoints
  getMe: () => request<UserProfile>("/api/me"),

  updateProfile: (body: {
    display_name?: string;
    education?: Education;
    interests?: string[];
    skills?: Array<{ name: string; level: number; source?: "manual" | "resume" }>;
    target_role_id?: string;
    onboarded?: boolean;
  }) => request<UserProfile>("/api/me/profile", { method: "PUT", body: JSON.stringify(body) }),

  deleteAccount: () => request<{ status: string }>("/api/me", { method: "DELETE" }),

  uploadResume: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<ResumeUploadResponse>("/api/resume/upload", { method: "POST", body: form });
  },

  getCareers: () => request<{ roles: CareerRole[]; skills_dictionary: DictionarySkill[] }>("/api/careers"),

  getCareer: (roleId: string) => request<CareerRole>(`/api/careers/${roleId}`),

  runAnalysis: (roleId?: string) =>
    request<AnalysisResponse>("/api/analysis", {
      method: "POST",
      body: JSON.stringify({ role_id: roleId }),
    }),

  getLatestAnalysis: () => request<AnalysisResponse>("/api/analysis/latest"),

  generateRoadmap: () => request<RoadmapResponse>("/api/roadmap/generate", { method: "POST" }),

  getRoadmap: () => request<RoadmapResponse>("/api/roadmap"),

  patchRoadmapStep: (stepId: string, done: boolean) =>
    request<RoadmapResponse>(`/api/roadmap/steps/${stepId}`, {
      method: "PATCH",
      body: JSON.stringify({ done }),
    }),

  getProjects: (roleId?: string) =>
    request<{ projects: ProjectItem[] }>(
      roleId ? `/api/projects?role_id=${encodeURIComponent(roleId)}` : "/api/projects"
    ),

  addProjectToRoadmap: (projectId: string) =>
    request<RoadmapResponse>(`/api/projects/${projectId}/add`, { method: "POST" }),

  getStudentAnalytics: () => request<StudentAnalyticsResponse>("/api/analytics/student"),

  getCohortAnalytics: () => request<CohortAnalyticsResponse>("/api/analytics/cohort"),
};
