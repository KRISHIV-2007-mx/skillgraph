# 02 – Architecture

## Diagram (text)
```
Browser (React) --Firebase Auth--> Firebase
     |  Bearer <ID token>
     v
FastAPI (Cloud Run) --verify token--> firebase-admin
     |--> Firestore (profiles, analyses, roadmaps, progress)
     |--> Vertex AI Gemini (resume parse, gap explain, roadmap)
     |--> data/roles.json (skill graph source of truth)
```

## Folder layout
```
frontend/
  src/
    main.tsx, App.tsx, router.tsx
    lib/ firebase.ts, api.ts, utils.ts
    context/ AuthContext.tsx
    components/
      layout/ Sidebar.tsx, Topbar.tsx, AppShell.tsx, ProtectedRoute.tsx
      graph/ SkillGraph.tsx, SkillNode.tsx, RoleNode.tsx, SkillDetailPanel.tsx
      dashboard/ StatCard.tsx, RoadmapCard.tsx, RecommendedSkills.tsx, Achievements.tsx
      ui/ Button.tsx, Input.tsx, Card.tsx, Toast.tsx, Spinner.tsx
    pages/
      Login.tsx, Signup.tsx (or a single AuthPage with tabs), ForgotPassword.tsx
      Onboarding.tsx, Dashboard.tsx, CareerExplorer.tsx (route /careers),
      LearningRoadmap.tsx, Projects.tsx, Analytics.tsx, Settings.tsx, NotFound.tsx
backend/
  app/
    main.py            (FastAPI app, CORS, routers)
    config.py          (env settings via pydantic-settings)
    auth.py            (get_current_user dependency)
    db.py              (Firestore client)
    models.py          (Pydantic schemas)
    routers/ profile.py, resume.py, careers.py, analysis.py, roadmap.py, progress.py, analytics.py
    services/ skills_engine.py, gemini.py, resume_parser.py, roadmap_builder.py
    data/ roles.json
  tests/
  requirements.txt, Dockerfile
```

## Routes (frontend)
| Path | Page | Auth |
|---|---|---|
| /login, /signup, /forgot-password | auth | public only (redirect to /dashboard if signed in) |
| /onboarding | first-time setup | protected |
| /dashboard | main dashboard | protected |
| /careers | Career Explorer (role list + role detail + compare) | protected |
| /roadmap | Learning Roadmap | protected |
| /projects | Project recommendations | protected |
| /analytics | Student progress analytics; placement view for role=officer | protected |
| /settings | profile, target role, sign out | protected |

## Engine design (important)
1. `skills_engine.py` is **pure Python, no AI**: normalises skill names (aliases like "py" -> "Python"),
   computes gaps, status, readiness and prerequisite order from `roles.json`. This is the reliable core.
2. `gemini.py` only *enhances*: extracts skills and levels from resume text, writes friendly explanations,
   and expands the roadmap. Every Gemini call is wrapped in try/except with a timeout of 20s and falls back
   to the deterministic result.
3. Gemini responses must be JSON validated with Pydantic; on invalid JSON retry once, then fall back.
