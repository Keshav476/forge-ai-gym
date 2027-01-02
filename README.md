# Forge — AI Gym

An Android-only training app built with Expo, React Native and TypeScript. Forge combines macro
tracking, on-device meal scanning, workout-plan generation, an 800+ movement library,
Liftoff-style strength ranking, a fatigue body map and rehab protocols in one dark,
instrument-like interface.

Version **1.1.0** adds a TrainLibre-style daily diary and weekly plan, faster set logging with
set types and RPE/RIR, rest-timer notifications, reusable routines, lifting tools, body
measurements and a searchable workout history.

## Download the Android APK

Grab the latest build from the [GitHub Releases page](https://github.com/Keshav476/forge-ai-gym/releases/latest).
The current release is a universal APK for Android 7.0+ (arm64-v8a and armeabi-v7a), 79 MB because the JavaScript bundle and ML Kit model are embedded.

- It is signed with the standard Android debug key, so it is ready for sideloading but **not for
  the Play Store**. Enable “Install unknown apps” for your browser or file manager, then open the
  APK.
- The scanner and coach work without Metro, a server, a Manus subscription or an API key.
- If Android blocks an update over an older debug-signed copy, uninstall the old copy first.

## Screens

| Today | Train | Live session |
| --- | --- | --- |
| ![Today dashboard](docs/screenshots/today.png) | ![Weekly training plan](docs/screenshots/train.png) | ![Set logging](docs/screenshots/session.png) |

| Session summary | Lifting tools | Fuel |
| --- | --- | --- |
| ![Workout summary](docs/screenshots/summary.png) | ![1RM and plate tools](docs/screenshots/tools.png) | ![Macro and wellness tracking](docs/screenshots/fuel.png) |

## What it does

- **Today** — a date strip and six at-a-glance tiles for calories, protein, water, carbs, fat and
  bodyweight, plus readiness, the coach briefing, the selected day's session or rest day, a daily
  hydration/caffeine/supplement protocol and recent training.
- **Train** — a Monday-to-Sunday plan with rest days, done/missed/today states, one-tap logging,
  saved routines, freestyle sessions and a featured exercise list.
- **Session** — set-by-set logging with warm-up, working, failure and drop tags; RPE and RIR;
  previous-session reference; a warm-up ramp generator; per-side plate math; supersets; set and
  exercise notes; a rest timer that schedules a local notification when the phone is locked; PR
  detection; a full-screen finish summary; and save-as-routine.
- **Tools** — a 1RM estimator with a percentage/rep table, a visual plate calculator in kg or lb,
  and a warm-up ramp builder.
- **History** — every session grouped by month and filterable by plan, freestyle or rehab, with a
  detail view, PR badges, repeat workout and save routine.
- **Fuel** — calorie and macro targets, per-meal logging, a bundled food database, custom foods,
  a photo/description meal estimator, water, caffeine and a supplement checklist.
- **Body** — front/back fatigue map, per-muscle recovery countdown, weekly set counts and tape
  measurements for weight, waist, chest, arm and thigh.
- **Rank** — a 1–1000 strength rating per lift, scaled by bodyweight, age and sex, with nine tiers
  from Ember to Apex.
- **Rehab** — multi-phase protocols for common issues with pain check-ins, progression rules and
  red flags.
- **Profile** — daily targets, equipment and injury preferences, a JSON data export, and shortcuts
  to every tool.

Warm-up sets are excluded from volume, working-set counts, PR detection and fatigue so the numbers
reflect the work that actually drives progress.

## On-device intelligence

The app does **not** call a cloud LLM, use a Manus subscription, or require an API key.

- **Meal photos** are resized on the phone and labelled with Google ML Kit Image Labeling. The
  labels are matched against the bundled food table to produce an editable estimate with grams,
  portion size and macros. The photo never leaves the device.
- **Meal descriptions** such as “2 rotis, dal and a glass of milk” are parsed locally by a
  quantity/unit/alias parser.
- **Workout plans** are built by a local rules engine from the profile, equipment, injuries,
  training days and session length. Plan adjustments (“shorten sessions”, “avoid shoulder work”,
  “swap barbell for dumbbell”) are applied by local rules.

ML Kit requires an Android development or production build; it does not run in Expo Go. The web
preview falls back to description parsing and a standard-plate estimate.

## Run it

```bash
pnpm install
pnpm dev          # API on :3000 and Expo web preview on :8081
```

For the native Android app, including the scanner:

```bash
pnpm android      # expo run:android, requires Android Studio/SDK or a connected device
```

The first native build downloads the ML Kit Android dependency. Grant camera, photo-library and
notification permissions when prompted.

## Checks

```bash
pnpm check        # TypeScript
pnpm test         # Vitest domain tests
pnpm build        # server bundle
```

## Project layout

```text
app/                 Expo Router screens and tabs
components/          design-system primitives and domain widgets
lib/domain/          pure engines: rank, fatigue, nutrition, plan, lifting, wellness, schedule
lib/vision/          ML Kit labeler and label-to-food estimator
lib/data/            bundled exercise, food and rehab datasets
lib/store/           Zustand store with AsyncStorage persistence
server/              Express + tRPC auth/system routes only
tests/               Vitest tests for domain logic
plugins/             Expo config plugins (ML Kit namespace)
```

## Data and privacy

Training, nutrition, rank, rehab, routines, measurements and scan state are stored locally with
AsyncStorage. There is no account requirement and no server database. Export a JSON backup from
Profile before changing phones. Exercise demo images load from a CDN with a local fallback;
everything else works offline.

## Disclaimer

Forge is an educational training tool, not medical advice. Rehab content is a template for common
progressions; persistent pain, sharp pain, numbness or red-flag symptoms need a clinician.
