import type {
  ActivityLevel,
  FoodLogEntry,
  Goal,
  MacroTargets,
  Profile,
} from "@shared/domain";

/**
 * Nutrition math.
 * Mifflin–St Jeor BMR, activity multiplier, goal adjustment, then protein-first macro split.
 * All targets are rounded to practical numbers a lifter can actually hit.
 */

const ACTIVITY_FACTOR: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very: 1.725,
  extra: 1.9,
};

const GOAL_DELTA: Record<Goal, number> = {
  build_muscle: 0.1,
  lose_fat: -0.2,
  get_stronger: 0.06,
  recomp: 0,
  general_health: 0,
};

const PROTEIN_PER_KG: Record<Goal, number> = {
  build_muscle: 2.0,
  lose_fat: 2.2,
  get_stronger: 1.9,
  recomp: 2.1,
  general_health: 1.6,
};

export const GOAL_LABEL: Record<Goal, string> = {
  build_muscle: "Build muscle",
  lose_fat: "Lose fat",
  get_stronger: "Get stronger",
  recomp: "Recomposition",
  general_health: "General health",
};

export const basalMetabolicRate = (profile: Profile): number => {
  const { weightKg, heightCm, age, sex } = profile;
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(base + (sex === "male" ? 5 : -161));
};

export const computeTargets = (profile: Profile): MacroTargets => {
  const bmr = basalMetabolicRate(profile);
  const tdee = Math.round(bmr * ACTIVITY_FACTOR[profile.activity]);
  const kcal = Math.round(tdee * (1 + GOAL_DELTA[profile.goal]));
  const protein = Math.round(profile.weightKg * PROTEIN_PER_KG[profile.goal]);
  const fat = Math.max(Math.round((kcal * 0.27) / 9), Math.round(profile.weightKg * 0.6));
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, carbs, fat, bmr, tdee };
};

export const todayKey = (date = new Date()): string => {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const dateKeyOffset = (daysAgo: number): string => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return todayKey(date);
};

export interface DayTotals {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  entries: number;
}

export const sumEntries = (entries: FoodLogEntry[]): DayTotals =>
  entries.reduce<DayTotals>(
    (acc, entry) => ({
      kcal: acc.kcal + entry.kcal,
      protein: acc.protein + entry.protein,
      carbs: acc.carbs + entry.carbs,
      fat: acc.fat + entry.fat,
      entries: acc.entries + 1,
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0, entries: 0 },
  );

export const roundTotals = (totals: DayTotals): DayTotals => ({
  kcal: Math.round(totals.kcal),
  protein: Math.round(totals.protein),
  carbs: Math.round(totals.carbs),
  fat: Math.round(totals.fat),
  entries: totals.entries,
});

export const macroPct = (value: number, target: number): number =>
  target <= 0 ? 0 : Math.min(1.25, value / target);

/** Macros for an arbitrary gram amount, from per-100 g values. */
export const scaleMacros = (
  per100: { kcal: number; protein: number; carbs: number; fat: number },
  grams: number,
) => {
  const f = grams / 100;
  return {
    kcal: Math.round(per100.kcal * f),
    protein: Math.round(per100.protein * f * 10) / 10,
    carbs: Math.round(per100.carbs * f * 10) / 10,
    fat: Math.round(per100.fat * f * 10) / 10,
  };
};

export const remaining = (targets: MacroTargets, totals: DayTotals) => ({
  kcal: Math.round(targets.kcal - totals.kcal),
  protein: Math.round(targets.protein - totals.protein),
  carbs: Math.round(targets.carbs - totals.carbs),
  fat: Math.round(targets.fat - totals.fat),
});

export const mealLabels: Array<{ key: FoodLogEntry["meal"]; label: string }> = [
  { key: "breakfast", label: "Breakfast" },
  { key: "lunch", label: "Lunch" },
  { key: "dinner", label: "Dinner" },
  { key: "snack", label: "Snacks" },
];

/** Sensible default meal by time of day. */
export const mealForNow = (date = new Date()): FoodLogEntry["meal"] => {
  const hour = date.getHours();
  if (hour < 11) return "breakfast";
  if (hour < 16) return "lunch";
  if (hour < 21) return "dinner";
  return "snack";
};
