# SkillGraph – AI-Powered Career & Skill Gap Analyzer

> **From what you know to what the industry needs.**

SkillGraph compares a student's resume or self-reported skills against target industry roles, detects missing or weak prerequisites, visualizes the skill dependency graph, and generates a personalized, step-by-step learning roadmap.

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, `@xyflow/react` (SkillGraph), Recharts, Framer Motion, Lucide Icons
- **Backend:** Python, FastAPI, Pydantic v2, `pypdf`, `firebase-admin`, `google-genai` (Vertex AI Gemini with deterministic fallback)
- **Database & Auth:** Firebase Authentication + Cloud Firestore (with automatic local JSON store & local dev auth fallback when GCP/Firebase credentials are not configured)

## Quick Start

### 1. Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Health check: `GET http://localhost:8000/health` -> `{"status":"ok"}`

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### 3. Tests & Checks
```bash
# Backend tests
cd backend && pytest

# Frontend unit tests & build
cd frontend && npm test -- --run && npm run build
```

### 4. Seed Demo Data
```bash
cd backend
python -m scripts.seed_demo
```
Seeds `demo@skillgraph.app` (Krishiv M) plus 30 demo students for the Placement Officer cohort analytics view.

> Note: Career Readiness scores are estimates for learning guidance, not formal industry assessments.
