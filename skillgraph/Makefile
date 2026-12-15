.PHONY: dev-frontend dev-backend test seed build

dev-frontend:
	cd frontend && npm run dev

dev-backend:
	cd backend && uvicorn app.main:app --reload --port 8000

test:
	cd backend && pytest
	cd frontend && npm test -- --run

seed:
	cd backend && python -m scripts.seed_demo

build:
	cd frontend && npm run build
