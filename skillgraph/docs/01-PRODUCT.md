# 01 – Product

## Problem
Students don't know which skills employers expect, can't see the gap between their academic knowledge
and industry requirements, don't know what to learn first, and struggle to choose projects that
strengthen their resume.

## Solution
SkillGraph builds a personalised career roadmap: it compares the student's skills to a target role,
detects gaps (missing, weak, prerequisite), visualises them as an interactive graph, and generates a
step-by-step learning plan with projects and milestones.

## Users
1. **Student** (primary): full flow, own data only.
2. **Placement officer / faculty** (secondary): read-only aggregate view of the most common skill gaps
   across students in their college. Keep this to one page.

## Core flow (the MVP)
1. Sign up / sign in
2. Onboarding: upload resume (PDF) OR enter skills manually, plus education and interests
3. Choose target role (Cybersecurity Analyst, Software Developer, Data Analyst; more later)
4. AI skill analysis: extracted skills are matched to the role's required skills
5. Gap detection: each required skill gets a level and status: Strong / Intermediate / Needs work / Missing
6. Dashboard: interactive skill graph, readiness score, stats
7. Personalised roadmap: ordered steps, project suggestions, milestones
8. Progress tracking: mark steps complete, readiness updates

## Skill status thresholds
| Score | Status |
|---|---|
| 70-100 | Strong |
| 50-69 | Intermediate |
| 15-49 | Needs work |
| 0-14 | Missing |

## Readiness score
`readiness = sum(skill_weight * min(student_level, 100)) / sum(skill_weight)` for the role's required skills.
Show it as "Career Readiness" with the note: "Estimate for guidance, not an industry assessment."
(Docs example uses 45% for a Cybersecurity demo; the dashboard screenshot uses 75% for Krishiv. Both are
seed data; the real number is always computed.)

## Standout feature: interactive SkillGraph
Nodes = skills. Edges = prerequisite relationships. Center node = target role with match %.
Click a skill (e.g. Penetration Testing) -> side panel shows prerequisites (Networking, Linux, Python,
Web Security) with the student's level on each, and a "Start learning" button that opens the roadmap step.
Node colors: green = strong, amber = intermediate/needs work, red = missing.

## Feature list and priority
| Priority | Feature |
|---|---|
| P0 | Auth, manual skills entry, role selection, gap analysis, skill graph, roadmap, dashboard |
| P1 | Resume PDF upload and AI extraction, project recommender, progress tracker |
| P2 | Placement officer dashboard, achievements/streaks, quizzes |

## Out of scope
Payments, real job-listing scraping, real-time chat, mobile apps.
