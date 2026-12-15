import json
from pathlib import Path
from typing import Any, TypeVar

from pydantic import BaseModel

from app.config import get_settings
from app.models import AnalysisResponse, ResumeParsePayload, RoadmapResponse
from app.services.resume_parser import fallback_parse_resume
from app.services.skills_engine import engine

T = TypeVar("T", bound=BaseModel)

PROMPTS_DIR = Path(__file__).resolve().parent.parent.parent.parent / "prompts"


def _load_prompt(filename: str) -> str:
    path = PROMPTS_DIR / filename
    if path.exists():
        return path.read_text(encoding="utf-8")
    return ""


def _strip_json_fences(raw: str) -> str:
    text = raw.strip()
    if text.startswith("```"):
        lines = text.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].startswith("```"):
            lines = lines[:-1]
        text = "\n".join(lines).strip()
    return text


def _call_gemini_json(prompt_text: str, schema_cls: type[T]) -> T | None:
    settings = get_settings()
    if not settings.ai_enabled or not settings.google_cloud_project:
        return None
    try:
        from google import genai
        from google.genai import types

        client = genai.Client(
            vertexai=True,
            project=settings.google_cloud_project,
            location=settings.vertex_location,
        )
        for attempt in range(2):
            extra = (
                "\nReturn ONLY valid JSON matching the schema. No markdown."
                if attempt == 1
                else ""
            )
            response = client.models.generate_content(
                model=settings.gemini_model,
                contents=prompt_text + extra,
                config=types.GenerateContentConfig(
                    temperature=0.2,
                    http_options=types.HttpOptions(timeout=20_000),
                ),
            )
            cleaned = _strip_json_fences(response.text or "")
            try:
                data = json.loads(cleaned)
                return schema_cls.model_validate(data)
            except Exception:
                continue
    except Exception:
        return None
    return None


class _SummaryPayload(BaseModel):
    summary: str


class _RoadmapEnhanceStep(BaseModel):
    title: str
    skill_id: str
    duration_hours: int
    level: str
    why: str


class _RoadmapEnhanceProject(BaseModel):
    title: str
    skills: list[str]
    difficulty: str


class _RoadmapEnhancePayload(BaseModel):
    steps: list[_RoadmapEnhanceStep]
    projects: list[_RoadmapEnhanceProject] = []


def parse_resume_with_ai(resume_text: str) -> tuple[ResumeParsePayload, str]:
    template = _load_prompt("resume_parse.md")
    skill_names = ", ".join(s["name"] for s in engine.list_skills())
    prompt = (
        template.replace("{{SKILL_DICTIONARY}}", skill_names)
        .replace("{{RESUME_TEXT}}", resume_text[:12000])
    )
    if prompt:
        parsed = _call_gemini_json(prompt, ResumeParsePayload)
        if parsed and parsed.skills:
            return parsed, "gemini"
    return fallback_parse_resume(resume_text), "fallback"


def explain_gap_with_ai(analysis: AnalysisResponse) -> str:
    template = _load_prompt("gap_explain.md")
    if template:
        compact_skills = [
            {
                "name": s.name,
                "level": s.level,
                "required": s.required,
                "status": s.status,
            }
            for s in analysis.skills
        ]
        prompt = (
            template.replace("{{ROLE}}", analysis.role_name)
            .replace("{{ANALYSIS_JSON}}", json.dumps(compact_skills))
        )
        res = _call_gemini_json(prompt, _SummaryPayload)
        if res and res.summary.strip():
            return res.summary.strip()
    return analysis.summary


def enhance_roadmap_with_ai(
    analysis: AnalysisResponse, base_roadmap: RoadmapResponse
) -> RoadmapResponse:
    template = _load_prompt("roadmap.md")
    if not template or not base_roadmap.steps:
        return base_roadmap
    ordered_gaps: list[dict[str, Any]] = [
        {
            "skill_id": step.skill_id,
            "skill_name": step.skill_name,
            "duration_hours": step.duration_hours,
            "level": step.level,
        }
        for step in base_roadmap.steps
    ]
    prompt = (
        template.replace("{{ROLE}}", analysis.role_name)
        .replace("{{ORDERED_GAPS_JSON}}", json.dumps(ordered_gaps))
    )
    res = _call_gemini_json(prompt, _RoadmapEnhancePayload)
    if not res or not res.steps:
        return base_roadmap

    by_skill = {s.skill_id: s for s in res.steps}
    for step in base_roadmap.steps:
        enhanced = by_skill.get(step.skill_id)
        if enhanced:
            step.title = enhanced.title[:90]
            if enhanced.why:
                step.why = enhanced.why[:180]
    return base_roadmap
