# Forge 1.1 design reference

## Train Libre (inspiration)

- Product: https://trainlibre.com/
- App Store: https://apps.apple.com/us/app/train-libre-gym-calories/id6767055511
- Training plan docs: https://trainlibre.com/docs/user-guide/training-plans/
- Recovery model docs: https://trainlibre.com/docs/features/muscle-recovery-model/
- Feature comparison: https://trainlibre.com/docs/features/app-comparison/

Key patterns worth adapting, not copying:

1. Diary dashboard with a date strip and "At a glance" 2-column metric tiles:
   calories, protein, water, carbs, fat, weight. Tiles use a strong accent colour and a
   progress fill, with supplements and steps below.
2. Workout screen: set-by-set logging with warm-ups, working sets, failure, dropsets, RPE/RIR,
   rest timer, and previous-performance reference.
3. Weekly training plan with routines assigned to weekdays, explicit rest days, completion state.
4. Muscle recovery map with per-muscle readiness and time-to-ready.
5. Measurements (waist, arm) and weight trend.
6. Offline-first, no account, local data, optional AI.

Forge adaptation: keep the charcoal/ember instrument theme; use tinted dark cards rather than
Train Libre's flat bright cards. Add a date strip, glance tiles, hydration/caffeine/supplement
checklist, weekly schedule, routines, set types/RPE, rest notifications, measurements, tools.

## Features users ask for online

Sources:
- https://www.reddit.com/r/workout/comments/1renyqs/what_features_would_you_like_to_see_in_a_gym_app/
- https://www.reddit.com/r/workout/comments/1x6j7i2/im_building_a_fitness_tracking_app_what_features/
- https://www.reddit.com/r/workout/comments/1snlsi3/honest_review_of_every_major_workout_tracker_app/

Common requests:
- Fast set logging; rest timer that works in the background.
- Warm-up / working / failure / dropset labels, RPE/RIR.
- Custom exercises and custom workout templates/routines.
- Plate calculator, 1RM estimator, warm-up generator.
- Exercise history/trendlines and clear PRs.
- Body measurements and progress photos.
- Water, caffeine, supplements, sleep, steps.
- Data export/backup, offline/no account.
- Beginner vs expert density; avoid clutter.

## Implemented in Forge 1.1

- Date strip and at-a-glance tiles (calories, protein, water, carbs, fat, weight).
- Hydration, caffeine, creatine and supplement checklist.
- Weekly Mon-Sun schedule with rest days and completion state.
- Saved routines from sessions; start/delete.
- Set types (warm-up, working, failure, drop), RPE and RIR, set notes, supersets.
- Rest timer local notifications + haptics.
- Training tools: 1RM percentages, plate calculator, warm-up ramp.
- Exercise history sparkline and PR context.
- Body measurements (waist, chest, arm, thigh, hips).
- Session history detail and repeat workout.
- JSON data export via the Android share sheet.
- Version 1.1.0, new APK/release.
