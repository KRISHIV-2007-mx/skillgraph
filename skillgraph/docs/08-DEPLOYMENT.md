# 08 – Deployment

## One-time setup
1. Create a Google Cloud project; enable: Cloud Run, Cloud Build, Artifact Registry, Firestore, Vertex AI, Identity Toolkit.
2. Create a Firebase project on the same GCP project. Enable Authentication -> Email/Password and Google. Create Firestore (production mode) and deploy `firestore.rules`.
3. Register a Web app in Firebase and copy config into `frontend/.env` (`VITE_FIREBASE_*`).
4. Give the Cloud Run service account roles: `Cloud Datastore User`, `Vertex AI User`, `Firebase Authentication Viewer` (token verification needs no extra role but project ID must match).

## Backend (Cloud Run)
Dockerfile:
```
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
ENV PORT=8080
CMD exec uvicorn app.main:app --host 0.0.0.0 --port $PORT
```
Deploy:
```
gcloud run deploy skillgraph-api --source backend --region asia-south1 --allow-unauthenticated \
  --set-env-vars GOOGLE_CLOUD_PROJECT=<id>,CORS_ORIGINS=https://<frontend-domain>,AI_ENABLED=true,VERTEX_LOCATION=us-central1
```
(`--allow-unauthenticated` is fine because the app verifies Firebase tokens itself.)

## Frontend
Set `VITE_API_BASE_URL=https://<cloud-run-url>` then `npm run build` and `firebase deploy --only hosting`
(or serve `dist/` from a Cloud Run nginx container).

## After deploy: auth must-do
- Add the Hosting/Cloud Run domain to Firebase **Authorized domains**.
- Add the frontend domain to the backend `CORS_ORIGINS`.
- Test A1, A8, A9, A10 from docs/06 on the live URL.
