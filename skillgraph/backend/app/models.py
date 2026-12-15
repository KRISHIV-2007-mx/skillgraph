from typing import Literal

from pydantic import BaseModel, Field


class ErrorBody(BaseModel):
    code: str
    message: str


class ErrorResponse(BaseModel):
    error: ErrorBody


class Education(BaseModel):
    degree: str = ""
    year: int = Field(default=1, ge=1, le=6)
    college: str = ""


class SkillInput(BaseModel):
    name: str
    level: int = Field(ge=0, le=100)
    source: Literal["manual", "resume"] = "manual"


class UserSkill(BaseModel):
    skill_id: str
    name: str
    level: int = Field(ge=0, le=100)
    source: Literal["manual", "resume"] = "manual"


class StreakInfo(BaseModel):
    current: int = 0
    last_active_date: str | None = None


class ProfileUpdate(BaseModel):
    display_name: str | None = None
    education: Education | None = None
    interests: list[str] | None = None
    skills: list[SkillInput] | None = None
    target_role_id: str | None = None
    onboarded: bool | None = None


class UserProfile(BaseModel):
    uid: str
    email: str
    display_name: str
    photo_url: str | None = None
    role: Literal["student", "officer"] = "student"
    college_id: str | None = None
    created_at: str
    onboarded: bool = False
    education: Education = Field(default_factory=Education)
    interests: list[str] = Field(default_factory=list)
    target_role_id: str = "cybersecurity_analyst"
    skills: list[UserSkill] = Field(default_factory=list)
    streak: StreakInfo = Field(default_factory=StreakInfo)
    achievements: list[str] = Field(default_factory=list)


class ExtractedSkill(BaseModel):
    name: str
    level: int = Field(ge=0, le=100)
    evidence: str = ""


class ResumeParsePayload(BaseModel):
    skills: list[ExtractedSkill] = Field(default_factory=list)
    education: str = ""


class ResumeUploadResponse(BaseModel):
    skills: list[ExtractedSkill]
    education: str = ""
    source: Literal["gemini", "fallback"] = "fallback"


class AnalysisRequest(BaseModel):
    role_id: str | None = None


class AnalyzedSkill(BaseModel):
    skill_id: str
    name: str
    category: str = "general"
    level: int = Field(ge=0, le=100)
    required: int = Field(ge=0, le=100)
    status: Literal["strong", "intermediate", "needs_work", "missing"]
    weight: int = Field(ge=1, le=5)
    prerequisites: list[str] = Field(default_factory=list)
    resources: list[dict[str, str]] = Field(default_factory=list)


class PrerequisiteEdge(BaseModel):
    from_skill: str = Field(alias="from")
    to_skill: str = Field(alias="to")

    model_config = {"populate_by_name": True}


class AnalysisResponse(BaseModel):
    role_id: str
    role_name: str
    readiness: int = Field(ge=0, le=100)
    match_percent: int = Field(ge=0, le=100)
    skills: list[AnalyzedSkill]
    prerequisites: list[dict[str, str]]
    summary: str
    generated_at: str
    note: str = "Estimate for guidance, not an industry assessment."


class ResourceLink(BaseModel):
    title: str
    url: str


class RoadmapStep(BaseModel):
    id: str
    order: int
    title: str
    skill_id: str
    skill_name: str
    duration_hours: int = 2
    level: Literal["Beginner", "Intermediate", "Advanced"] = "Beginner"
    status: Literal["done", "next_up", "locked"] = "locked"
    why: str = ""
    resources: list[ResourceLink] = Field(default_factory=list)


class RoadmapMilestone(BaseModel):
    title: str
    after_step: str


class ProjectItem(BaseModel):
    id: str
    title: str
    description: str = ""
    skills: list[str]
    difficulty: Literal["Beginner", "Intermediate", "Advanced"] = "Intermediate"
    duration_hours: int = 6
    added_to_roadmap: bool = False


class RoadmapResponse(BaseModel):
    role_id: str
    steps: list[RoadmapStep]
    milestones: list[RoadmapMilestone] = Field(default_factory=list)
    projects: list[ProjectItem] = Field(default_factory=list)
    generated_at: str


class StepPatchRequest(BaseModel):
    done: bool


class ProgressPoint(BaseModel):
    date: str
    readiness: int
    skills_mastered: int


class StudentAnalyticsResponse(BaseModel):
    streak: int
    skills_mastered: int
    total_skills: int
    readiness: int
    overall_progress: int
    achievements: list[str]
    history: list[ProgressPoint]


class CohortGapItem(BaseModel):
    skill_id: str
    skill: str
    missing_count: int
    avg_level: int


class CohortAnalyticsResponse(BaseModel):
    students: int
    avg_readiness: int
    top_gaps: list[CohortGapItem]


class LocalLoginRequest(BaseModel):
    email: str
    password: str


class LocalSignupRequest(BaseModel):
    email: str
    password: str
    display_name: str = ""
    role: Literal["student", "officer"] = "student"


class LocalAuthResponse(BaseModel):
    token: str
    user: UserProfile


class ForgotPasswordRequest(BaseModel):
    email: str
