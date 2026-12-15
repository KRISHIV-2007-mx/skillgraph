# 07 – Build plan (execute one phase at a time)

Time-box for a hackathon: phases 0-5 are the MVP. Phases 6-8 are polish.

## Phase 0 – Scaffold (15 min)
Prompt: "Create the repo layout from docs/02-ARCHITECTURE.md. Vite React TS + Tailwind in frontend/, FastAPI in backend/,
copy data/ files into backend/app/data/. Add .env.example files, a root README with run commands, and Makefile targets: dev-frontend, dev-backend, test."
Checks: `npm run dev` shows a page; `uvicorn app.main:app --reload` serves GET /health -> {"status":"ok"}.

## Phase 1 – Authentication (45 min) **critical**
Prompt: "Implement auth exactly per docs/06-AUTH-BUG-FIX.md: Firebase config, AuthContext, ProtectedRoute, PublicOnlyRoute,
Login/Signup page with tabs, Google sign-in, forgot password, error mapper, backend get_current_user, /api/me that creates the profile.
Add the tests listed there."
Checks: acceptance criteria A1-A16; `pytest` and `npm test` pass.

## Phase 2 – Design system and app shell (45 min)
Prompt: "Implement tokens and components from docs/05-UI-DESIGN.md: Tailwind theme, Button, Input, Card, Spinner, Toast,
Sidebar, Topbar, AppShell. Route all pages with placeholders."
Checks: visual match to the dashboard screenshot layout; mobile 360px works (sidebar becomes drawer).

## Phase 3 – Skills engine and APIs (60 min)
Prompt: "Implement backend/app/services/skills_engine.py (alias normalisation, status thresholds, readiness, topological
ordering) and routers: profile, careers, analysis, roadmap, progress per docs/03-API.md and docs/04-DATA-MODEL.md.
Use data/roles.json. Write pytest tests with data/sample_student.json: Cybersecurity readiness must be deterministic and
Linux must be ordered before SIEM tools."
Checks: pytest green; curl examples return the documented JSON.

## Phase 4 – Onboarding and role selection (45 min)
Prompt: "Build the 3-step Onboarding (education/interests, manual skills with sliders + autocomplete, role cards), save via
PUT /api/me/profile, then run POST /api/analysis and POST /api/roadmap/generate and land on /dashboard."
Checks: new account -> onboarding -> dashboard with real computed numbers.

## Phase 5 – Dashboard and interactive SkillGraph (75 min)
Prompt: "Build Dashboard per docs/05-UI-DESIGN.md with React Flow: You node, skill nodes, role node, glowing animated edges,
SkillDetailPanel with prerequisites (selecting Penetration Testing must reveal Networking, Linux, Python, Web Security).
Add stat cards, roadmap card, recommended skills, achievements. Wire to real API data with skeleton loaders."
Checks: clicking nodes works; changing target role updates graph; no console errors.

## Phase 6 – Resume upload with Gemini (45 min)
Prompt: "Add POST /api/resume/upload (PDF, 5 MB max, pypdf text extraction), prompts/resume_parse.md with Gemini on Vertex AI,
JSON validation with Pydantic, keyword fallback. Add drag-and-drop UI in onboarding and Settings."
Checks: sample PDF returns skills; with Gemini disabled (`AI_ENABLED=false`) the fallback still returns skills.

## Phase 7 – Roadmap, projects, progress (45 min)
Prompt: "Finish Learning Roadmap page (mark done, unlock next, readiness recalculates, streak updates), Projects page, Analytics page,
achievements (Quiz Master, Consistency, Goal Achiever) awarded by simple rules."
Checks: completing a step raises readiness and unlocks the next step.

## Phase 8 – Placement officer view and polish (30 min)
Prompt: "Add /analytics officer view with GET /api/analytics/cohort, seed 30 demo students via backend/scripts/seed_demo.py, empty states,
error boundaries, favicon, page titles, and final accessibility pass."
Checks: officer sees top gaps chart; Lighthouse accessibility >= 90 on dashboard.

## Final checklist
- [ ] `npm run build` and `ruff check` clean
- [ ] All tests pass
- [ ] Demo account `demo@skillgraph.app` seeded with Krishiv M data
- [ ] Deployed per docs/08-DEPLOYMENT.md and login verified on the live URL
