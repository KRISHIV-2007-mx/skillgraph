# 03 – API (FastAPI)

Base path: `/api`. All routes except `/health` require header `Authorization: Bearer <Firebase ID token>`.
Errors always return `{ "error": { "code": "string", "message": "human readable" } }` with proper HTTP status.

| Method | Path | Purpose |
|---|---|---|
| GET | /health | liveness check (public) |
| GET | /api/me | current user + profile (creates profile doc on first call) |
| PUT | /api/me/profile | save education, interests, skills, target role |
| POST | /api/resume/upload | multipart PDF (max 5 MB) -> extracted skills |
| GET | /api/careers | list roles |
| GET | /api/careers/{role_id} | role detail incl. required skills and graph edges |
| POST | /api/analysis | run gap analysis for current user and role |
| GET | /api/analysis/latest | latest analysis |
| POST | /api/roadmap/generate | build roadmap from latest analysis |
| GET | /api/roadmap | current roadmap |
| PATCH | /api/roadmap/steps/{step_id} | mark step done/undone |
| GET | /api/projects?role_id= | project recommendations from gaps |
| GET | /api/analytics/student | streak, mastered count, progress history |
| GET | /api/analytics/cohort | officers only: top gaps across students |

## Key payloads

### PUT /api/me/profile
```json
{
  "display_name": "Krishiv M",
  "education": { "degree": "B.E. Computer Science", "year": 3, "college": "Example College" },
  "interests": ["security", "cloud"],
  "skills": [ { "name": "Python", "level": 85 }, { "name": "Networking", "level": 65 } ],
  "target_role_id": "cybersecurity_analyst"
}
```

### POST /api/resume/upload  -> 200
```json
{ "skills": [ { "name": "Python", "level": 80, "evidence": "Built 3 scripts for log parsing" } ],
  "education": "B.E. Computer Science", "source": "gemini" }
```
`source` is `"gemini"` or `"fallback"` (keyword matching against the skills dictionary).

### POST /api/analysis  body `{ "role_id": "cybersecurity_analyst" }` -> 200
```json
{
  "role_id": "cybersecurity_analyst",
  "readiness": 45,
  "match_percent": 92,
  "skills": [
    { "skill_id": "python", "name": "Python", "level": 85, "required": 70, "status": "strong", "weight": 2 },
    { "skill_id": "linux", "name": "Linux", "level": 30, "required": 70, "status": "needs_work", "weight": 3 },
    { "skill_id": "siem", "name": "SIEM tools", "level": 10, "required": 60, "status": "missing", "weight": 3 }
  ],
  "prerequisites": [ { "from": "networking", "to": "penetration_testing" } ],
  "summary": "You are strongest in Python. Focus on Linux and SIEM next.",
  "generated_at": "ISO-8601"
}
```
`match_percent` is a role-fit indicator (skills overlap); `readiness` is the weighted level score.

### POST /api/roadmap/generate -> 200
```json
{
  "steps": [
    { "id": "s1", "order": 1, "title": "Learn Linux Fundamentals", "skill_id": "linux",
      "duration_hours": 2, "level": "Beginner", "status": "next_up",
      "resources": [ { "title": "...", "url": "https://..." } ] },
    { "id": "s2", "order": 2, "title": "Practice Networking Concepts", "skill_id": "networking",
      "duration_hours": 3, "level": "Intermediate", "status": "locked" },
    { "id": "s3", "order": 3, "title": "Build a Security Project", "skill_id": "siem",
      "duration_hours": 5, "level": "Advanced", "status": "locked" }
  ],
  "milestones": [ { "title": "Linux basics", "after_step": "s1" } ],
  "projects": [ { "title": "Home SIEM lab", "skills": ["siem", "linux"], "difficulty": "Advanced" } ]
}
```
Step ordering: topologically sort missing/weak skills by prerequisite edges, then by weight descending.
Only the first incomplete step is `next_up`; later ones are `locked` until the previous is done.

### GET /api/analytics/cohort (officer only)
```json
{ "students": 42, "top_gaps": [ { "skill": "SIEM tools", "missing_count": 31 }, { "skill": "Linux", "missing_count": 27 } ] }
```
