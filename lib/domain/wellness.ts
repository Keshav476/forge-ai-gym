import type { DailyLog } from "@shared/domain";

export const CREATINE_TARGET_G = 5;
export const CAFFEINE_LIMIT_MG = 400;

export interface SupplementDefinition {
  id: string;
  label: string;
  dose: string;
  note: string;
}

/**
 * A deliberately small starter stack. These are the supplements people most often track
 * in a gym diary; the app records adherence, it does not recommend starting any of them.
 */
export const SUPPLEMENTS: SupplementDefinition[] = [
  { id: "creatine", label: "Creatine", dose: "5 g", note: "Daily, timing does not matter much." },
  { id: "omega3", label: "Omega-3", dose: "2 g", note: "EPA + DHA combined." },
  { id: "vitamin_d", label: "Vitamin D", dose: "2000 IU", note: "Especially in low-sun months." },
  { id: "magnesium", label: "Magnesium", dose: "300 mg", note: "Optional; take it with food if it upsets your stomach." },
];

export const emptyDailyLog = (date: string): DailyLog => ({
  date,
  waterMl: 0,
  caffeineMg: 0,
  creatineG: 0,
  supplements: [],
  sleepHours: null,
  steps: null,
});

export const waterGoalMl = (weightKg: number): number => {
  const raw = Math.max(1500, Math.min(5000, weightKg * 35));
  return Math.round(raw / 250) * 250;
};

export const hydrationPct = (waterMl: number, weightKg: number): number =>
  Math.min(1.25, waterMl / Math.max(1, waterGoalMl(weightKg)));

export const caffeinePct = (caffeineMg: number): number =>
  Math.min(1.25, caffeineMg / CAFFEINE_LIMIT_MG);

export const supplementTaken = (log: DailyLog, id: string): boolean => log.supplements.includes(id);

export const withSupplement = (log: DailyLog, id: string, taken: boolean): DailyLog => {
  const supplements = taken
    ? Array.from(new Set([...log.supplements, id]))
    : log.supplements.filter((item) => item !== id);
  return {
    ...log,
    supplements,
    creatineG: id === "creatine" ? (taken ? CREATINE_TARGET_G : 0) : log.creatineG,
  };
};

export const wellnessScore = (log: DailyLog, weightKg: number): number => {
  const water = Math.min(1, log.waterMl / Math.max(1, waterGoalMl(weightKg)));
  const caffeine = log.caffeineMg <= CAFFEINE_LIMIT_MG ? 1 : 0.4;
  const supplements = Math.min(1, log.supplements.length / 3);
  const sleep = log.sleepHours == null ? 0.5 : Math.min(1, log.sleepHours / 8);
  return Math.round((water * 0.35 + caffeine * 0.15 + supplements * 0.2 + sleep * 0.3) * 100);
};
