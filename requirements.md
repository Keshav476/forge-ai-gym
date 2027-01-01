# Forge — Requirements

Android-only AI gym app. Local-first: all training, nutrition, fatigue and rehab data lives on
the device (AsyncStorage), so the app is fully usable offline. The project backend is used only
for AI calls that need a server-held credential (plan generation, natural-language meal parsing).

## 1. Onboarding and profile

- Capture name, sex, age, height, bodyweight, goal, experience, training days/week, session
  length, equipment access, activity level and injury history.
- Every calculation in the app derives from this profile: TDEE and macros, plan volume,
  rank scaling (age, bodyweight, sex), fatigue recovery, rehab suggestions.
- Profile is editable later; changes recalculate targets and rank immediately.
- Onboarding offers a one-tap sample athlete (six weeks of sessions, meals, rating snapshots and
  bodyweight history) so the app can be evaluated without filling the form.
- Sex is required for rank curves; age is used for the age-adjusted strength score; bodyweight
  is used for relative-strength scoring and protein targets.

## 2. AI workout plan generator

- Generates a multi-week split from the exercise library, with per-day exercises, sets, reps,
  RPE targets, rest and a short rationale per session and per plan.
- Inputs: goal, experience, days/week, session length, equipment, injuries, current fatigue.
- Plan output is validated against real library exercise IDs; invalid output falls back to the
  deterministic plan engine so the user always gets a usable plan.
- Regenerate and adjust: regenerate whole plan, or ask for a targeted adjustment (e.g. swap a
  movement, shorten sessions) without losing logged history.
- Active plan is stored locally with start date, current week and day rotation.

## 3. Exercise library

- 800+ movements sourced from the open `free-exercise-db` dataset (Unlicense), with demo images,
  primary/secondary muscles, equipment, difficulty, category and step-by-step instructions.
- Search by name/muscle, filter by muscle group, equipment and difficulty.
- Exercise detail: demo image, muscles worked (with body map), full step-by-step instructions,
  personal best, rank contribution where the lift is rankable, alternatives with the same
  pattern and equipment, and "add to session".

## 4. Workout logging

- Start a session from the plan or empty; add exercises from the library.
- Set-by-set weight, reps and RPE entry, previous-set hints, rest timer, set completion.
- Automatic PR detection (estimated 1RM), per-session volume and muscle stimulus.
- Post-session summary: volume, sets per muscle, new PRs, rank change, fatigue added.
- Finishing a session updates fatigue, rank history and analytics.

## 5. Strength ranking (Liftoff-style)

- 1–1000 strength rating per lift, from estimated 1RM (Epley, reps capped at 30) relative to
  bodyweight, scaled continuously by bodyweight, age and sex.
- Nine tiers: Ember, Iron, Bronze, Silver, Gold, Platinum, Diamond, Titan, Apex.
- Per-lift rank list with progress to the next tier, overall rating from the best lifts, and a
  history chart.
- Rating is provisional until at least three rankable lifts are logged; the app explains this.

## 6. Body map and fatigue

- Interactive front/back anatomy map colored by per-muscle fatigue (ready → overtrained).
- Per-muscle recovery percentage and hours-to-recovered countdown.
- Daily readiness score combining local muscle fatigue and 7-day systemic load.
- Muscle detail on tap: last trained, weekly sets, fatigue, suggested action.

## 7. Nutrition and macros

- TDEE (Mifflin–St Jeor × activity) with goal adjustment, protein/fat/carb split by goal.
- Daily rings for calories, protein, carbs and fat; remaining values; per-meal log.
- Food search over a bundled food database with per-100g and serving macros; custom food entry;
  quantity editing; delete entries.
- Natural-language AI meal entry ("2 eggs, toast with butter, black coffee") parsed into items,
  editable before saving; falls back to a local parser when offline.
- History: 14-day calorie/protein chart and adherence percentage.

## 8. Rehab protocols

- Library of multi-phase protocols for common issues: rotator cuff/shoulder impingement, low
  back pain, patellofemoral knee pain, Achilles tendinopathy, lateral epicondylitis, ankle
  sprain, hamstring strain, ACL return-to-sport.
- Each protocol: phases with weeks, goals, exercises and dosage, progression criteria, red flags,
  and return-to-training guidance.
- Start a protocol: it tracks the active phase, weekly schedule and pain check-ins (0–10) with
  automatic progress/regress advice.
- Rehab work is excluded from strength ranking and flagged separately in fatigue.

## 9. Today dashboard and progress

- Today: readiness, current tier, next session, macro rings, recovery alerts, daily briefing.
- Progress: strength rating trend, weekly volume (8 weeks), bodyweight trend with manual
  weigh-ins, macro adherence over the last seven logged days, best lifts and recent sessions.

## 10. Platform and quality constraints

- Android-first (Expo Go / APK). Portrait, one-handed, dark industrial theme.
- No account required; no server database writes. All AI calls degrade gracefully offline.
- Domain logic (rank, fatigue, nutrition, plan) is unit-tested.
- Educational fitness content, not medical advice; rehab screens state this.
