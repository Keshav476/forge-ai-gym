# Forge — AI Gym

An Android-only training app built with Expo, React Native and TypeScript. Forge combines macro
tracking, on-device meal scanning, workout-plan generation, an 800+ movement library,
Liftoff-style strength ranking, a fatigue body map and rehab protocols in one dark, instrument-like
interface.

## Download the Android APK

Grab the latest build from the [GitHub Releases page](https://github.com/Keshav476/forge-ai-gym/releases/latest).
The current release is a **79 MB universal APK** for Android 7.0+ (arm64-v8a and armeabi-v7a).

- It is signed with the standard Android debug key, so it is ready for sideloading but **not for
  the Play Store**. Enable “Install unknown apps” for your browser or file manager, then open the
  APK.
- The JavaScript bundle and ML Kit model are embedded. The scanner works without Metro, a server,
  a Manus subscription or an API key.
- If Android blocks an update over an older debug-signed copy, uninstall the old copy first.

## What it does

- **Today** — readiness, current rank, next session, macro rings and a daily briefing.
- **Train** — build or regenerate a training block, browse the exercise library and start a
  session with set-by-set logging, rest timers and PR detection.
- **Fuel** — calorie and macro targets, per-meal logging, a bundled food database, custom foods
  and a photo/description meal estimator.
- **Body** — front/back fatigue map, per-muscle recovery countdown, weekly set counts and rehab
  entry points.
- **Rank** — a 1–1000 strength rating per lift, scaled by bodyweight, age and sex, with nine tiers
  from Ember to Apex.
- **Rehab** — multi-phase protocols for common issues with pain check-ins, progression rules and
  red flags.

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

The first native build downloads the ML Kit Android dependency. Grant camera or photo-library
permission when prompted.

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
lib/domain/          pure engines: rank, fatigue, nutrition, plan, meal parser
lib/vision/          ML Kit labeler and label-to-food estimator
lib/data/            bundled exercise, food and rehab datasets
lib/store/           Zustand store with AsyncStorage persistence
server/              Express + tRPC auth/system routes only
tests/               Vitest tests for domain logic
plugins/             Expo config plugins (ML Kit namespace)
```

## Data and privacy

Training, nutrition, rank, rehab and scan state are stored locally with AsyncStorage. There is no
account requirement and no server database. Exercise demo images load from a CDN with a local
fallback; everything else works offline.

## Disclaimer

Forge is an educational training tool, not medical advice. Rehab content is a template for common
progressions; persistent pain, sharp pain, numbness or red-flag symptoms need a clinician.
