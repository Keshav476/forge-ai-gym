# Forge — Architecture & Design

## Product

Forge is an Android-only training operating system: AI-built plans, an 800+ movement library,
Liftoff-style strength ranks, a per-muscle fatigue body map, macro tracking and rehab protocols.
It is local-first. Training, nutrition, fatigue, rank history and rehab state are stored on the
device; the backend exists only to hold the LLM credential for two AI features.

## Stack

| Layer | Choice |
| --- | --- |
| Runtime | Expo SDK 58, React Native 0.88, TypeScript (fixed Mobile Dev starter) |
| Routing | Expo Router (tabs + stack) |
| Styling | NativeWind tokens + StyleSheet for primitives; dark-only palette |
| State | Zustand with AsyncStorage persistence, one store per domain slice |
| Charts | Hand-rolled react-native-svg (rings, bars, sparklines) |
| Anatomy | `react-native-body-highlighter` 3.2 (MIT) on react-native-svg |
| Data | Bundled exercise library (free-exercise-db, Unlicense), food table, rehab protocols |
| Backend | Express + tRPC (`server/routers.ts`), `invokeLLM` from `server/_core/llm.ts` |
| AI model | `gpt-6-luna` (JSON-schema structured output, low cost), server-side fallback chain |

## Directory map

```
app/                      routes
  (tabs)/index.tsx        Today
  (tabs)/train.tsx        Plan + library entry
  (tabs)/nutrition.tsx    Macros
  (tabs)/body.tsx         Fatigue map + rehab entry
  (tabs)/rank.tsx         Strength rating
  onboarding.tsx          Profile capture
  session/[id].tsx        Active workout
  exercise/[id].tsx       Exercise detail
  plan/generate.tsx       AI plan builder
  plan/[id].tsx           Plan detail
  rehab/index.tsx         Protocol library
  rehab/[id].tsx          Protocol detail + check-ins
  progress.tsx            Analytics
  profile.tsx             Settings
components/               design-system primitives + domain widgets
lib/domain/               pure engines: rank, fatigue, nutrition, plan, analytics
lib/store/                zustand slices + persistence
lib/data/                 bundled datasets + generators
server/routers.ts         ai.generatePlan, ai.parseMeal, ai.adjustPlan
tests/                    vitest unit tests for domain engines
```

## Data flow

1. Profile (age, sex, weight, goal, equipment, injuries) is the root input.
2. Nutrition targets = Mifflin–St Jeor BMR × activity × goal delta, protein g/kg, fat 25% kcal.
3. Plan engine selects movement-pattern slots by split, filters the library by equipment and
   level, and emits weeks → days → exercises with sets/reps/RPE/rest.
4. Logging a set writes `SetLog` rows; fatigue derives from those rows on read (pure function of
   set time, muscle involvement, RPE, per-muscle half-life), so history edits stay consistent.
5. Rank derives from best sets per rankable lift using bodyweight, age and sex curves; it is
   never stored as mutable state, only snapshots for the history chart.
6. AI endpoints receive compact JSON context and return validated JSON; any failure falls back to
   the deterministic engines so the app never dead-ends.

## Design

**Design Movement.** Industrial precision — the visual language of a steel mill control room and
a competition powerlifting scoreboard, filtered through modern product design. Not "neon cyber";
molten metal and calibrated instruments.

**Core Principles.**
1. Instruments, not dashboards: every number has a unit, a scale and a reference.
2. One accent, earned: ember orange marks heat, effort and progress; everything else is graphite.
3. Dense but calm: tight data blocks separated by hairlines, generous outer margins.
4. The body is the hero: anatomy and load are drawn, not listed.

**Color Philosophy.** Near-black graphite (`#0B0B0C`) is the shop floor; bone white (`#F2EFE9`)
is chalk and printed labels; ember (`#FF5A1F`) is hot metal — the only saturated color allowed to
carry meaning, from the readiness ring to the active set. Recovery uses cool mint (`#6FE3C1`) as
the complementary temperature: cool metal is safe to train. Tier metals are literal: wood, iron,
bronze, silver, gold, platinum, diamond, titanium, apex white-gold.

**Layout Paradigm.** A vertical "instrument column": a persistent status rail at the top (rank
chip, readiness), then full-bleed measurement blocks that touch both edges, separated by 1px
hairlines rather than floating cards. Numbers sit left-aligned on a monospace grid; labels are
small uppercase condensed caps. Actions live in a bottom sheet or a floating ember pill, never in
a grid of equal buttons.

**Signature Elements.**
1. Calibration ticks: 2–4px tick marks along the left edge of metric blocks, like a gauge.
2. Ember arc: the readiness ring and progress arcs use a hot gradient with a hard cap line.
3. Stencil tier insignia: a hexagonal plate with the tier initial, engraved lines and metal color.

**Interaction Philosophy.** Direct manipulation of numbers: tap a set to edit, drag-free steppers
with haptic ticks, long-press for history. Destructive actions require a confirm sheet. Everything
answers within one frame; the app never shows a blocking spinner for local data.

**Animation.** 180–240ms, ease-out cubic. Ring values animate from previous to new; the body map
cross-fades heat colors; list items enter with 20ms stagger and 8px rise, once per screen mount.
No looping decoration except a slow 6s breathing glow on the active set row. Haptics on set
completion and PR detection.

**Typography System.** Barlow Condensed (600/700) for display and section headers, uppercase with
+2% tracking; Inter (400/500/600) for body and controls; JetBrains Mono (500) for all numerics,
units and labels, tabular by construction. Scale: 44/32 display, 20 section, 15 body, 11 label.

**Brand Essence.** The training instrument for lifters who want to know exactly where they stand.
Precise, intense, unsentimental.

**Brand Voice.** Short, declarative, second person. "You have 2 lifts left before Gold." /
"Quads are still hot. Give them 18 hours." No cheerleading, no exclamation marks.

**Wordmark & Logo.** A stencil-cut "F" built from three offset bars with a chipped top edge,
sitting inside a hex plate; the negative space forms an anvil silhouette. Works at 24px.

**Signature Brand Color.** Ember `#FF5A1F`.

## AI endpoints

`ai.generatePlan` takes profile, goal, days/week, equipment, injuries, recent fatigue and the
candidate exercise catalog (id, name, pattern, muscles, equipment, level). It returns a plan whose
exercise IDs are validated against the catalog; unknown IDs are dropped, empty days are repaired
from the deterministic engine, and any transport failure returns `fallback: true` with the
deterministic plan. `ai.parseMeal` takes free text plus a small food vocabulary and returns items
with quantity, unit and macros, clamped to sane ranges. `ai.adjustPlan` applies a natural-language
instruction to an existing plan, returning only changed days. All three use JSON schema, a 20s
timeout and a model fallback chain.

## Constraints and risks

- Android-only: no iOS-specific UI; native notifications and background scheduling are out of
  scope for this version.
- Rehab content is educational and carries a medical disclaimer; red flags route to a clinician.
- Exercise images load from a CDN (jsDelivr mirror of free-exercise-db) with a drawn muscle-glyph
  fallback, so the library still reads offline.
- Managed database is not used by the app; no user data leaves the device except AI prompt text.
