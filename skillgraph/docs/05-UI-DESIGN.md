# 05 – UI design system (matches the dashboard screenshot)

## Look and feel
Premium dark UI, near-black background with a soft **crimson/maroon radial glow** in the top-right,
**gold** accent for primary actions and connection lines, glassy dark cards with thin borders and rounded corners.

## Tokens (Tailwind theme extend)
| Token | Value |
|---|---|
| bg | #0B0B0F |
| bg-glow | radial-gradient(circle at 85% 10%, rgba(140,20,40,.35), transparent 55%) |
| surface | rgba(255,255,255,0.04), border rgba(255,255,255,0.08) |
| surface-solid | #14141A |
| text | #F4F4F6 ; muted #9A9AA5 |
| gold | #E9B44C (gradient to #F6D27A) |
| crimson | #B3263F (progress bars, high-priority badge) |
| success | #22C55E (strong skill check) |
| warning | #F59E0B (needs work "!" badge) |
| danger | #EF4444 (missing) |
| radius | cards 16px, pills 999px |
Font: Inter (UI), headings semibold. Numbers large and bold.

## App shell
- **Sidebar (left, 200-220px):** logo (rising bar chart icon + "SkillGraph" in gold/white), tagline under it
  ("From what you know to what the industry needs."). Nav items with icons: Dashboard, Career Explorer,
  Learning Roadmap, Projects, Analytics, Settings. Active item has a crimson-tinted rounded highlight with gold border.
  Bottom: "Level Up Your Career" promo card (rocket icon, "Explore Now" gold button -> /careers), then user chip (avatar, name, "Student", chevron menu with Sign out).
- **Topbar:** search box ("Search skills, roles, or companies...") that filters roles/skills and jumps to /careers; notification bell with red dot; "Google Cloud" pill badge.
- Greeting: "Welcome back, {firstName}! 👋" with subtitle "Let's explore your skill graph and build your dream career."

## Dashboard layout (top to bottom)
1. **Hero skill graph card** (React Flow, ~300px tall):
   - Left: "You" node (circle with gold ring, avatar icon, "75% Ready").
   - Middle-left and right: skill pill nodes (icon, name, percent, status badge: green check = strong, amber "!" = needs work, red "!" = weak/missing).
   - Center: large role node: shield icon, "Your Dream Job", role name, "92% Match" pill, "Top Companies" logo row, "Explore Career ->" button.
   - Edges: curved, glowing gold lines from You -> skills -> role; edges of weak skills are crimson/dashed. Animated particles along edges (CSS or Framer Motion).
   - Clicking a node opens `SkillDetailPanel` (right drawer): prerequisites, current level vs required, resources, "Start learning".
2. **Four stat cards:** Overall Progress (72%, +12%, progress bar), Skills Mastered (12/20 with sparkline), Study Streak (18 Days with flame), Career Readiness (75%, +8%, bar).
3. **Three bottom cards:**
   - Personalized Learning Roadmap: vertical timeline, first item has "Next Up" tag and a crimson "Start" button, others show lock icons, each with hours and level (Beginner / Intermediate / Advanced). "View All ->" goes to /roadmap.
   - Recommended Skills: icon, name, priority badge (High Priority crimson, Medium Priority amber).
   - Your Achievements: badges (Quiz Master, Consistency, Goal Achiever) with small captions.

## Auth screens (see docs/06)
Same dark theme. Centered glass card, logo on top, tabs "Sign in | Create account", Google button, divider "or", fields, primary gold button.
Left half on desktop: animated mini skill graph illustration and tagline; hidden on mobile.

## Other screens
- **Onboarding (3 steps, progress dots):** 1) education + interests 2) upload resume (drag and drop) or add skills with level sliders and autocomplete from roles.json 3) pick target role cards.
- **Career Explorer (/careers):** grid of role cards (icon, avg salary range label "illustrative", demand, required skills count), search + filter, role detail drawer with skill requirements, "Set as target" and "Compare with my skills".
- **Learning Roadmap:** full timeline, expand step for resources, mark complete (confetti + readiness update).
- **Projects:** cards with difficulty, skills trained, "Add to roadmap".
- **Analytics:** student -> readiness over time line chart, skills radar; officer -> bar chart of top cohort gaps.
- **Settings:** profile, target role, delete account, sign out.

## Quality bar
Skeleton loaders, empty states with a clear CTA, toasts for errors, keyboard focus rings, aria-labels on icon buttons, contrast >= 4.5:1 for text.
