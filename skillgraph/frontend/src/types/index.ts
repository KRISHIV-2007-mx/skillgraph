export type SkillStatus = "strong" | "intermediate" | "needs_work" | "missing";

export interface Education {
  degree: string;
  year: number;
  college: string;
}

export interface UserSkill {
  skill_id: string;
  name: string;
  level: number;
  source: "manual" | "resume";
}

export interface StreakInfo {
  current: number;
  last_active_date: string | null;
}

export interface UserProfile {
  uid: string;
  email: string;
  display_name: string;
  photo_url?: string | null;
  role: "student" | "officer";
  college_id?: string | null;
  created_at: string;
  onboarded: boolean;
  education: Education;
  interests: string[];
  target_role_id: string;
  skills: UserSkill[];
  streak: StreakInfo;
  achievements: string[];
}

export interface ResourceLink {
  title: string;
  url: string;
}

export interface AnalyzedSkill {
  skill_id: string;
  name: string;
  category: string;
  level: number;
  required: number;
  status: SkillStatus;
  weight: number;
  prerequisites: string[];
  resources: ResourceLink[];
}

export interface PrerequisiteEdge {
  from: string;
  to: string;
}

export interface AnalysisResponse {
  role_id: string;
  role_name: string;
  readiness: number;
  match_percent: number;
  skills: AnalyzedSkill[];
  prerequisites: PrerequisiteEdge[];
  summary: string;
  generated_at: string;
  note: string;
}

export interface RoadmapStep {
  id: string;
  order: number;
  title: string;
  skill_id: string;
  skill_name: string;
  duration_hours: number;
  level: "Beginner" | "Intermediate" | "Advanced";
  status: "done" | "next_up" | "locked";
  why: string;
  resources: ResourceLink[];
}

export interface RoadmapMilestone {
  title: string;
  after_step: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  description: string;
  skills: string[];
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  duration_hours: number;
  added_to_roadmap: boolean;
}

export interface RoadmapResponse {
  role_id: string;
  steps: RoadmapStep[];
  milestones: RoadmapMilestone[];
  projects: ProjectItem[];
  generated_at: string;
}

export interface RoleRequiredSkill {
  skill_id: string;
  required: number;
  weight: number;
  name?: string;
  category?: string;
  prerequisites?: string[];
  resources?: ResourceLink[];
}

export interface CareerRole {
  id: string;
  name: string;
  icon: string;
  description: string;
  top_companies: string[];
  salary_range: string;
  demand: string;
  required_count: number;
  required: RoleRequiredSkill[];
  edges?: PrerequisiteEdge[];
}

export interface DictionarySkill {
  id: string;
  name: string;
  category: string;
  prerequisites: string[];
  aliases: string[];
  resources: ResourceLink[];
}

export interface ExtractedSkill {
  name: string;
  level: number;
  evidence: string;
}

export interface ResumeUploadResponse {
  skills: ExtractedSkill[];
  education: string;
  source: "gemini" | "fallback";
}

export interface ProgressPoint {
  date: string;
  readiness: number;
  skills_mastered: number;
}

export interface StudentAnalyticsResponse {
  streak: number;
  skills_mastered: number;
  total_skills: number;
  readiness: number;
  overall_progress: number;
  achievements: string[];
  history: ProgressPoint[];
}

export interface CohortGapItem {
  skill_id: string;
  skill: string;
  missing_count: number;
  avg_level: number;
}

export interface CohortAnalyticsResponse {
  students: number;
  avg_readiness: number;
  top_gaps: CohortGapItem[];
}
