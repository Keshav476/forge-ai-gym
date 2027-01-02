import type { MuscleKey, SessionLog } from "@shared/domain";

import { MUSCLES, MUSCLE_LIST } from "./muscles";

/**
 * Fatigue model.
 *
 * Every completed working set deposits stimulus into its primary muscles (full weight) and
 * secondary muscles (partial weight), scaled by effort. Stimulus decays exponentially with a
 * per-muscle half-life (34–72 h, following published recovery windows), and the remaining load is
 * squashed into a 0–100 fatigue score. Everything is derived from logged sets, so editing history
 * immediately changes the map.
 */

const LN2 = Math.log(2);
const FATIGUE_SCALE = 7; // load units that produce ~63% of the fatigue ceiling
const READY_FATIGUE = 22;

export interface MuscleFatigue {
  muscle: MuscleKey;
  fatigue: number;
  load: number;
  hoursToReady: number;
  lastTrainedAt: number | null;
  weeklySets: number;
}

export interface Readiness {
  score: number;
  label: string;
  systemic: number;
  top: MuscleFatigue[];
  ready: MuscleFatigue[];
}

const rpeFactor = (rpe: number | null, reps: number): number => {
  const effort = rpe == null ? 0.78 : Math.min(Math.max((rpe - 4) / 6, 0.18), 1.15);
  const repFactor = reps >= 12 ? 1.08 : reps <= 3 ? 0.92 : 1;
  return effort * repFactor;
};

export const computeFatigue = (
  sessions: SessionLog[],
  exerciseIndex: Record<string, { primary: MuscleKey[]; secondary: MuscleKey[] }>,
  now = Date.now(),
): Record<MuscleKey, MuscleFatigue> => {
  const load: Record<string, number> = {};
  const lastTrained: Record<string, number | null> = {};
  const weeklySets: Record<string, number> = {};
  const weekAgo = now - 7 * 24 * 3600 * 1000;

  for (const muscle of MUSCLE_LIST) {
    load[muscle.key] = 0;
    lastTrained[muscle.key] = null;
    weeklySets[muscle.key] = 0;
  }

  for (const session of sessions) {
    if (session.rehab) continue;
    for (const entry of session.entries) {
      const exercise = exerciseIndex[entry.exerciseId];
      if (!exercise) continue;
      for (const set of entry.sets) {
        if (set.reps <= 0 || set.at > now || set.type === "warmup") continue;
        const ageHours = Math.max(0, (now - set.at) / 3600000);
        const effort = rpeFactor(set.rpe, set.reps);
        for (const muscle of exercise.primary) {
          const meta = MUSCLES[muscle];
          if (!meta) continue;
          load[muscle] += effort * Math.exp((-LN2 * ageHours) / meta.halfLife);
          if (!lastTrained[muscle] || set.at > (lastTrained[muscle] as number)) lastTrained[muscle] = set.at;
          if (set.at >= weekAgo) weeklySets[muscle] += 1;
        }
        for (const muscle of exercise.secondary) {
          const meta = MUSCLES[muscle];
          if (!meta) continue;
          load[muscle] += effort * 0.45 * Math.exp((-LN2 * ageHours) / meta.halfLife);
          if (set.at >= weekAgo) weeklySets[muscle] += 0.5;
        }
      }
    }
  }

  const result = {} as Record<MuscleKey, MuscleFatigue>;
  for (const muscle of MUSCLE_LIST) {
    const meta = MUSCLES[muscle.key];
    const muscleLoad = load[muscle.key] ?? 0;
    const fatigue = Math.min(100, 100 * (1 - Math.exp(-muscleLoad / FATIGUE_SCALE)));
    const thresholdLoad = -FATIGUE_SCALE * Math.log(1 - READY_FATIGUE / 100);
    const hoursToReady =
      muscleLoad <= thresholdLoad ? 0 : (meta.halfLife * Math.log(muscleLoad / thresholdLoad)) / LN2;
    result[muscle.key] = {
      muscle: muscle.key,
      fatigue: Math.round(fatigue * 10) / 10,
      load: Math.round(muscleLoad * 100) / 100,
      hoursToReady: Math.round(hoursToReady),
      lastTrainedAt: lastTrained[muscle.key] ?? null,
      weeklySets: Math.round((weeklySets[muscle.key] ?? 0) * 10) / 10,
    };
  }
  return result;
};

export const computeReadiness = (
  fatigue: Record<MuscleKey, MuscleFatigue>,
  sessions: SessionLog[],
  now = Date.now(),
): Readiness => {
  const list = Object.values(fatigue).sort((a, b) => b.fatigue - a.fatigue);
  const top = list.slice(0, 6);
  const topAverage = top.reduce((sum, m) => sum + m.fatigue, 0) / Math.max(top.length, 1);

  const weekAgo = now - 7 * 24 * 3600 * 1000;
  let hardSets = 0;
  for (const session of sessions) {
    if (session.rehab || session.startedAt < weekAgo) continue;
    for (const entry of session.entries) {
      hardSets += entry.sets.filter(
        (s) => s.reps > 0 && s.type !== "warmup" && (s.rpe ?? 8) >= 7,
      ).length;
    }
  }
  const systemic = Math.min(100, (hardSets / 75) * 100);
  const score = Math.round(Math.min(100, Math.max(4, 100 - topAverage * 0.68 - systemic * 0.32)));
  const label =
    score >= 85 ? "Primed" : score >= 70 ? "Ready" : score >= 55 ? "Moderate" : score >= 35 ? "Low" : "Depleted";

  const ready = list
    .filter((m) => m.fatigue < 25 && m.weeklySets < 14)
    .sort((a, b) => (a.lastTrainedAt ?? 0) - (b.lastTrainedAt ?? 0))
    .slice(0, 4);

  return { score, label, systemic: Math.round(systemic), top, ready };
};

export const fatigueSummaryLine = (readiness: Readiness): string => {
  if (readiness.score >= 85) return "Systems green. Push the top set today.";
  if (readiness.score >= 70) return "Ready to train. Keep volume where the plan says.";
  if (readiness.score >= 55) return "Moderate readiness. Hold the prescribed load, skip the extra set.";
  if (readiness.score >= 35) return "Low readiness. Drop one set per movement and keep RPE under 8.";
  return "Depleted. Recovery work only — walk, stretch, sleep.";
};
