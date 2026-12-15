import json
import re
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from app.models import (
    AnalysisResponse,
    AnalyzedSkill,
    ProjectItem,
    ResourceLink,
    RoadmapMilestone,
    RoadmapResponse,
    RoadmapStep,
    UserSkill,
)

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "roles.json"


def load_roles_data() -> dict[str, Any]:
    with DATA_PATH.open("r", encoding="utf-8") as f:
        return json.load(f)


class SkillsEngine:
    """Deterministic skills normalization, gap analysis, and prerequisite ordering."""

    def __init__(self, data: dict[str, Any] | None = None) -> None:
        self.data = data or load_roles_data()
        self.thresholds = self.data.get(
            "status_thresholds", {"strong": 70, "intermediate": 50, "needs_work": 15}
        )
        self.skills_by_id: dict[str, dict[str, Any]] = {
            s["id"]: s for s in self.data.get("skills", [])
        }
        self.roles_by_id: dict[str, dict[str, Any]] = {
            r["id"]: r for r in self.data.get("roles", [])
        }
        self._alias_map: dict[str, str] = {}
        for s in self.data.get("skills", []):
            sid = s["id"]
            self._alias_map[self._clean(sid)] = sid
            self._alias_map[self._clean(s["name"])] = sid
            for alias in s.get("aliases", []):
                self._alias_map[self._clean(alias)] = sid

    @staticmethod
    def _clean(value: str) -> str:
        return re.sub(r"[^a-z0-9]+", " ", value.lower()).strip()

    def normalize_skill_id(self, name_or_id: str) -> str:
        cleaned = self._clean(name_or_id)
        if cleaned in self._alias_map:
            return self._alias_map[cleaned]
        slug = re.sub(r"[^a-z0-9]+", "_", name_or_id.lower()).strip("_")
        return slug or "custom_skill"

    def canonical_name(self, skill_id: str, fallback_name: str = "") -> str:
        if skill_id in self.skills_by_id:
            return self.skills_by_id[skill_id]["name"]
        return fallback_name or skill_id.replace("_", " ").title()

    def normalize_user_skills(
        self, raw_skills: list[dict[str, Any] | UserSkill]
    ) -> list[UserSkill]:
        merged: dict[str, UserSkill] = {}
        for item in raw_skills:
            if isinstance(item, UserSkill):
                name = item.name
                level = item.level
                source = item.source
                raw_id = item.skill_id or name
            else:
                name = str(item.get("name", "")).strip()
                level = int(item.get("level", 0))
                source = item.get("source", "manual")
                raw_id = str(item.get("skill_id") or name)
            if not name and not raw_id:
                continue
            sid = self.normalize_skill_id(raw_id or name)
            cname = self.canonical_name(sid, name)
            clamped = max(0, min(100, level))
            if sid in merged:
                if clamped > merged[sid].level:
                    merged[sid] = UserSkill(
                        skill_id=sid, name=cname, level=clamped, source=source
                    )
            else:
                merged[sid] = UserSkill(
                    skill_id=sid, name=cname, level=clamped, source=source
                )
        return list(merged.values())

    def status_for_level(self, level: int) -> str:
        if level >= self.thresholds.get("strong", 70):
            return "strong"
        if level >= self.thresholds.get("intermediate", 50):
            return "intermediate"
        if level >= self.thresholds.get("needs_work", 15):
            return "needs_work"
        return "missing"

    def list_roles(self) -> list[dict[str, Any]]:
        return self.data.get("roles", [])

    def list_skills(self) -> list[dict[str, Any]]:
        return self.data.get("skills", [])

    def get_role(self, role_id: str) -> dict[str, Any] | None:
        return self.roles_by_id.get(role_id)

    def get_role_edges(self, role_id: str) -> list[dict[str, str]]:
        role = self.get_role(role_id)
        if not role:
            return []
        req_ids = {r["skill_id"] for r in role.get("required", [])}
        edges: list[dict[str, str]] = []
        for sid in req_ids:
            skill = self.skills_by_id.get(sid)
            if not skill:
                continue
            for prereq in skill.get("prerequisites", []):
                if prereq in req_ids or prereq in self.skills_by_id:
                    edges.append({"from": prereq, "to": sid})
        return edges

    def analyze(
        self,
        user_skills: list[UserSkill],
        role_id: str,
        summary_override: str | None = None,
    ) -> AnalysisResponse:
        role = self.get_role(role_id)
        if not role:
            raise ValueError(f"Unknown role_id: {role_id}")

        level_map = {s.skill_id: s.level for s in user_skills}
        analyzed: list[AnalyzedSkill] = []
        weighted_sum = 0
        total_weight = 0
        matched_count = 0

        for req in role.get("required", []):
            sid = req["skill_id"]
            skill_meta = self.skills_by_id.get(sid, {})
            level = max(0, min(100, level_map.get(sid, 0)))
            weight = int(req.get("weight", 1))
            required_level = int(req.get("required", 60))
            status = self.status_for_level(level)

            weighted_sum += weight * level
            total_weight += weight
            if level > 0:
                matched_count += 1

            analyzed.append(
                AnalyzedSkill(
                    skill_id=sid,
                    name=skill_meta.get("name", sid.title()),
                    category=skill_meta.get("category", "general"),
                    level=level,
                    required=required_level,
                    status=status,  # type: ignore[arg-type]
                    weight=weight,
                    prerequisites=skill_meta.get("prerequisites", []),
                    resources=skill_meta.get("resources", []),
                )
            )

        readiness = round(weighted_sum / total_weight) if total_weight > 0 else 0
        req_count = len(role.get("required", []))
        match_percent = round((matched_count / req_count) * 100) if req_count > 0 else 0
        edges = self.get_role_edges(role_id)

        if summary_override:
            summary = summary_override
        else:
            summary = self.deterministic_summary(role["name"], analyzed)

        return AnalysisResponse(
            role_id=role_id,
            role_name=role["name"],
            readiness=readiness,
            match_percent=match_percent,
            skills=analyzed,
            prerequisites=edges,
            summary=summary,
            generated_at=datetime.now(UTC).isoformat(),
        )

    @staticmethod
    def deterministic_summary(role_name: str, skills: list[AnalyzedSkill]) -> str:
        if not skills:
            return f"Add skills to evaluate your readiness for {role_name}."
        strongest = max(skills, key=lambda s: s.level)
        gaps = sorted(
            [s for s in skills if s.level < s.required],
            key=lambda s: (s.weight * (s.required - s.level)),
            reverse=True,
        )
        if not gaps:
            return (
                f"Great work! You meet or exceed all target benchmarks for {role_name}, "
                f"led by {strongest.name} ({strongest.level}%)."
            )
        top_names = [g.name for g in gaps[:2]]
        gap_phrase = " and ".join(top_names)
        return (
            f"You are strongest in {strongest.name} ({strongest.level}%). "
            f"For {role_name}, focus on closing your gap in {gap_phrase} next."
        )

    def order_gap_skills(self, analysis: AnalysisResponse) -> list[AnalyzedSkill]:
        """Topologically sort incomplete skills by prerequisites, then weight descending."""
        gap_skills = [s for s in analysis.skills if s.level < s.required]
        if not gap_skills:
            # Even if all benchmarks are met, return top weighted skills for mastery polish
            gap_skills = sorted(analysis.skills, key=lambda s: s.weight, reverse=True)[:3]

        gap_map = {s.skill_id: s for s in gap_skills}
        in_degree: dict[str, int] = {sid: 0 for sid in gap_map}
        dependents: dict[str, list[str]] = {sid: [] for sid in gap_map}

        for sid, skill in gap_map.items():
            for prereq in skill.prerequisites:
                if prereq in gap_map:
                    in_degree[sid] += 1
                    dependents[prereq].append(sid)

        # Kahn's algorithm with priority queue behavior (weight desc, gap size desc)
        ready = [sid for sid, deg in in_degree.items() if deg == 0]
        ordered: list[AnalyzedSkill] = []

        while ready:
            ready.sort(
                key=lambda sid: (
                    gap_map[sid].weight,
                    gap_map[sid].required - gap_map[sid].level,
                ),
                reverse=True,
            )
            current = ready.pop(0)
            ordered.append(gap_map[current])
            for dep in dependents[current]:
                in_degree[dep] -= 1
                if in_degree[dep] == 0:
                    ready.append(dep)

        # Safety net for any cycle in custom data
        seen = {s.skill_id for s in ordered}
        for s in gap_skills:
            if s.skill_id not in seen:
                ordered.append(s)

        return ordered

    def build_roadmap(
        self,
        analysis: AnalysisResponse,
        completed_step_ids: set[str] | None = None,
        existing_projects: list[ProjectItem] | None = None,
    ) -> RoadmapResponse:
        ordered_gaps = self.order_gap_skills(analysis)
        completed = completed_step_ids or set()
        steps: list[RoadmapStep] = []
        milestones: list[RoadmapMilestone] = []

        for idx, skill in enumerate(ordered_gaps, start=1):
            step_id = f"s{idx}"
            if skill.level < 20:
                lvl = "Beginner"
                verb = "Learn"
                hours = 3
            elif skill.level < 50:
                lvl = "Intermediate"
                verb = "Practice"
                hours = 4
            else:
                lvl = "Advanced"
                verb = "Master"
                hours = 5

            resources = [
                ResourceLink(title=r.get("title", "Resource"), url=r.get("url", ""))
                for r in skill.resources
            ]
            steps.append(
                RoadmapStep(
                    id=step_id,
                    order=idx,
                    title=f"{verb} {skill.name}",
                    skill_id=skill.skill_id,
                    skill_name=skill.name,
                    duration_hours=hours,
                    level=lvl,  # type: ignore[arg-type]
                    status="done" if step_id in completed else "locked",
                    why=f"Raises {skill.name} from {skill.level}% toward the {skill.required}% target.",
                    resources=resources,
                )
            )
            if idx in (2, len(ordered_gaps)):
                milestones.append(
                    RoadmapMilestone(
                        title=f"{skill.name} checkpoint",
                        after_step=step_id,
                    )
                )

        # Ensure first incomplete step is next_up
        next_assigned = False
        for step in steps:
            if step.status != "done":
                if not next_assigned:
                    step.status = "next_up"
                    next_assigned = True
                else:
                    step.status = "locked"

        projects = existing_projects or self.recommend_projects(analysis)
        return RoadmapResponse(
            role_id=analysis.role_id,
            steps=steps,
            milestones=milestones,
            projects=projects,
            generated_at=datetime.now(UTC).isoformat(),
        )

    def recommend_projects(self, analysis: AnalysisResponse) -> list[ProjectItem]:
        role_id = analysis.role_id
        gap_ids = [s.skill_id for s in analysis.skills if s.level < s.required]
        catalog: dict[str, list[ProjectItem]] = {
            "cybersecurity_analyst": [
                ProjectItem(
                    id="proj_siem_lab",
                    title="Home SIEM Log Monitoring Lab",
                    description="Set up Wazuh or ELK on Linux to ingest auth logs, detect brute-force patterns, and build alert rules.",
                    skills=["siem", "linux", "networking"],
                    difficulty="Advanced",
                    duration_hours=8,
                ),
                ProjectItem(
                    id="proj_vuln_scanner",
                    title="Python Port & Web Header Scanner",
                    description="Write an async Python CLI that inspects open TCP ports and checks OWASP HTTP security headers.",
                    skills=["python", "networking", "web_security"],
                    difficulty="Intermediate",
                    duration_hours=5,
                ),
                ProjectItem(
                    id="proj_linux_hardening",
                    title="Linux Server Hardening & Audit Script",
                    description="Create a bash & Python checklist script that audits SSH config, firewall rules, and sudo permissions.",
                    skills=["linux", "cybersecurity"],
                    difficulty="Beginner",
                    duration_hours=4,
                ),
            ],
            "software_developer": [
                ProjectItem(
                    id="proj_fastapi_tracker",
                    title="RESTful Task & Auth Microservice",
                    description="Build a FastAPI + PostgreSQL/SQLite service with JWT auth, pytest suite, and clean API docs.",
                    skills=["apis", "sql", "testing", "git"],
                    difficulty="Intermediate",
                    duration_hours=7,
                ),
                ProjectItem(
                    id="proj_url_shortener",
                    title="Scalable URL Shortener & Analytics",
                    description="Design a rate-limited URL shortener with caching, collision handling, and a React dashboard.",
                    skills=["system_design", "web_dev", "data_structures"],
                    difficulty="Advanced",
                    duration_hours=9,
                ),
                ProjectItem(
                    id="proj_cli_dsa",
                    title="Algorithm Visualizer & Benchmark Suite",
                    description="Implement core graph and tree structures in Python with unit tests and interactive step visualization.",
                    skills=["python", "data_structures", "testing"],
                    difficulty="Beginner",
                    duration_hours=5,
                ),
            ],
            "data_analyst": [
                ProjectItem(
                    id="proj_ecommerce_sql",
                    title="E-Commerce Cohort & Funnel Analysis",
                    description="Query multi-table retail data with SQL window functions and visualize retention in Python/Matplotlib.",
                    skills=["sql", "pandas", "data_viz"],
                    difficulty="Intermediate",
                    duration_hours=6,
                ),
                ProjectItem(
                    id="proj_ab_test",
                    title="A/B Experimentation & Statistical Report",
                    description="Evaluate conversion lift using hypothesis testing, confidence intervals, and an executive dashboard.",
                    skills=["statistics", "python", "data_viz"],
                    difficulty="Intermediate",
                    duration_hours=5,
                ),
                ProjectItem(
                    id="proj_churn_baseline",
                    title="Customer Churn Prediction Baseline",
                    description="Clean customer datasets with Pandas and train an interpretable scikit-learn churn classifier.",
                    skills=["pandas", "ml", "python"],
                    difficulty="Advanced",
                    duration_hours=7,
                ),
            ],
        }
        items = catalog.get(role_id, [])
        if not gap_ids:
            return items
        # Prioritize projects addressing the student's current gap skills
        return sorted(
            items,
            key=lambda p: sum(1 for sid in p.skills if sid in gap_ids),
            reverse=True,
        )


engine = SkillsEngine()
