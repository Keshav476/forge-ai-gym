import type { Exercise, FoodLogEntry, Plan, Profile, RankSnapshot, SessionLog, SetEntry } from "@shared/domain";

import { EXERCISES, EXERCISE_INDEX } from "@/lib/data/exercises";
import { FOODS } from "@/lib/data/foods";
import { computeStrength } from "@/lib/domain/rank";
import { scaleMacros } from "@/lib/domain/nutrition";
import { buildPlan } from "@/lib/domain/plan";

/** Deterministic PRNG so the sample history looks the same every time. */
const mulberry32 = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const RATIOS: Record<string, number> = {
  squat: 1.25,
  front_squat: 1.05,
  bench: 0.9,
  incline_bench: 0.78,
  deadlift: 1.6,
  romanian_deadlift: 1.1,
  ohp: 0.6,
  row: 0.75,
  hip_thrust: 1.5,
};

const repTarget = (reps: string): number => {
  const numbers = reps.match(/\d+/g)?.map(Number) ?? [8];
  return numbers.length > 1 ? Math.round((numbers[0] + numbers[1]) / 2) : numbers[0];
};

const baseWeight = (exercise: Exercise, profile: Profile, week: number, setIndex: number, rand: () => number): { weight: number; bodyweight: boolean } => {
  const bw = profile.weightKg;
  const progress = 0.82 + week * 0.035;
  const fatigueDrop = 1 - setIndex * 0.04;
  const jitter = 0.97 + rand() * 0.06;
  if (exercise.rankLift && RATIOS[exercise.rankLift]) {
    const weight = bw * RATIOS[exercise.rankLift] * progress * fatigueDrop * jitter;
    return { weight: Math.max(20, Math.round(weight / 2.5) * 2.5), bodyweight: false };
  }
  if (exercise.rankLift === "pullup" || exercise.rankLift === "dip") {
    const added = week >= 3 ? 5 : 0;
    return { weight: added, bodyweight: true };
  }
  if (exercise.rankLift === "pushup") return { weight: 0, bodyweight: true };
  if (exercise.equipment === "bodyweight") return { weight: 0, bodyweight: true };
  if (exercise.equipment === "dumbbell") {
    return { weight: Math.max(6, Math.round((bw * 0.18 * progress * fatigueDrop) / 2) * 2), bodyweight: false };
  }
  if (exercise.equipment === "machine" || exercise.equipment === "cable") {
    return { weight: Math.max(10, Math.round((bw * 0.3 * progress * fatigueDrop) / 2.5) * 2.5), bodyweight: false };
  }
  if (exercise.equipment === "kettlebell") {
    return { weight: Math.max(8, Math.round(bw * 0.15 * progress)), bodyweight: false };
  }
  if (exercise.equipment === "barbell") {
    return { weight: Math.max(20, Math.round((bw * 0.45 * progress * fatigueDrop) / 2.5) * 2.5), bodyweight: false };
  }
  return { weight: Math.max(5, Math.round(bw * 0.1)), bodyweight: false };
};

export interface DemoHistory {
  sessions: SessionLog[];
  foods: FoodLogEntry[];
  plans: Plan[];
  rankHistory: RankSnapshot[];
}

export const buildDemoHistory = (profile: Profile, existingPlans: Plan[]): DemoHistory => {
  const rand = mulberry32(20270101);
  const plan = existingPlans.find((item) => item.active) ?? buildPlan(profile, EXERCISES, { weeks: 6 });
  const activePlan: Plan = { ...plan, active: true, startedAt: Date.now() - 42 * 86400000 };
  const sessions: SessionLog[] = [];
  const dayMs = 86400000;
  const start = Date.now() - 42 * dayMs;

  for (let week = 0; week < 6; week++) {
    activePlan.days.forEach((day, dayIndex) => {
      const startedAt = start + week * 7 * dayMs + Math.round(dayIndex * (7 / activePlan.days.length) * dayMs) + 9 * 3600000;
      if (startedAt > Date.now() - 3600000) return;
      const entries = day.exercises.slice(0, 5).map((planned) => {
        const exercise = EXERCISE_INDEX[planned.exerciseId];
        if (!exercise) return { exerciseId: planned.exerciseId, sets: [] };
        const sets: SetEntry[] = [];
        const target = repTarget(planned.reps);
        for (let s = 0; s < planned.sets; s++) {
          const load = baseWeight(exercise, profile, week, s, rand);
          sets.push({
            id: `demo-${week}-${dayIndex}-${planned.exerciseId}-${s}`,
            weightKg: load.weight,
            reps: Math.max(3, target - (s > 1 ? 1 : 0) + Math.round(rand() * 2 - 1)),
            rpe: Math.min(10, Math.round((planned.rpe + (s === planned.sets - 1 ? 0.5 : 0)) * 2) / 2),
            at: startedAt + s * (planned.restSec + 40) * 1000,
            bodyweight: load.bodyweight,
          });
        }
        return { exerciseId: planned.exerciseId, sets };
      });
      sessions.push({
        id: `demo-session-${week}-${dayIndex}`,
        planId: activePlan.id,
        dayId: day.id,
        title: day.label,
        focus: day.focus,
        startedAt,
        finishedAt: startedAt + 55 * 60000,
        entries,
        notes: "",
        rehab: false,
      });
    });
  }

  const rankHistory: RankSnapshot[] = [];
  for (let i = 1; i <= sessions.length; i++) {
    if (i % 3 !== 0) continue;
    const slice = sessions.slice(0, i);
    const summary = computeStrength(slice, profile, EXERCISE_INDEX);
    if (summary.score > 0) {
      rankHistory.push({ at: slice[slice.length - 1].finishedAt ?? slice[slice.length - 1].startedAt, score: summary.score });
    }
  }

  const foods: FoodLogEntry[] = [];
  const picks: Array<[number, string]> = [
    [0, "breakfast"],
    [3, "breakfast"],
    [9, "lunch"],
    [17, "lunch"],
    [24, "dinner"],
    [45, "dinner"],
    [68, "snack"],
    [80, "snack"],
  ];
  for (let d = 0; d < 3; d++) {
    const date = new Date(Date.now() - d * dayMs);
    const key = `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, "0")}-${`${date.getDate()}`.padStart(2, "0")}`;
    picks.forEach(([index, meal], i) => {
      const food = FOODS[(index + d * 5) % FOODS.length];
      const grams = Math.round(food.servingGrams * (0.85 + rand() * 0.5));
      const macros = scaleMacros(food, grams);
      foods.push({
        id: `demo-food-${d}-${i}`,
        date: key,
        meal: meal as FoodLogEntry["meal"],
        name: food.name,
        foodId: food.id,
        grams,
        kcal: macros.kcal,
        protein: macros.protein,
        carbs: macros.carbs,
        fat: macros.fat,
        source: "database",
        createdAt: date.getTime() + i * 3600000,
      });
    });
  }

  return { sessions, foods, plans: [activePlan], rankHistory };
};

/** A complete sample athlete so the app can be explored without onboarding. */
export const demoProfile = (): Profile => {
  const now = Date.now();
  return {
    name: "Arjun",
    sex: "male",
    age: 27,
    heightCm: 178,
    weightKg: 78,
    goal: "build_muscle",
    experience: "intermediate",
    daysPerWeek: 4,
    sessionMinutes: 60,
    equipment: ["barbell", "dumbbell", "cable", "bodyweight"],
    activity: "moderate",
    injuries: [],
    unitSystem: "metric",
    createdAt: now,
    updatedAt: now,
  };
};
