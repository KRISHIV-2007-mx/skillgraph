# 04 – Firestore data model

```
users/{uid}
  email, display_name, photo_url, role: "student" | "officer", college_id?, created_at, onboarded: bool
  education: { degree, year, college }
  interests: string[]
  target_role_id: string
  skills: [ { skill_id, name, level(0-100), source: "manual" | "resume" } ]
  streak: { current: number, last_active_date: "YYYY-MM-DD" }
  achievements: string[]

users/{uid}/analyses/{analysis_id}     -> payload of POST /api/analysis
users/{uid}/roadmaps/current           -> payload of roadmap + step status
users/{uid}/progress/{YYYY-MM-DD}      -> { readiness, skills_mastered }
```

## Rules
- `role` is set to `student` by the backend on creation. Officers are promoted manually (console or a seed script). Never trust a client-sent role.
- Backend uses the Admin SDK (bypasses rules); rules protect direct client access.

## firestore.rules
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid
                         && !(request.resource.data.diff(resource.data).affectedKeys().hasAny(['role']));
      match /{sub=**} {
        allow read, write: if request.auth != null && request.auth.uid == uid;
      }
    }
  }
}
```
