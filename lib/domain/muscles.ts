import type { MuscleKey } from "@shared/domain";

/** Body-highlighter slugs supported by react-native-body-highlighter. */
export type BodySlug =
  | "abs"
  | "adductors"
  | "ankles"
  | "biceps"
  | "calves"
  | "chest"
  | "deltoids"
  | "feet"
  | "forearm"
  | "gluteal"
  | "hamstring"
  | "hands"
  | "head"
  | "knees"
  | "lower-back"
  | "neck"
  | "obliques"
  | "quadriceps"
  | "tibialis"
  | "trapezius"
  | "triceps"
  | "upper-back";

export interface MuscleMeta {
  key: MuscleKey;
  label: string;
  short: string;
  slug: BodySlug;
  /** hours for ~50% of accumulated fatigue to clear */
  halfLife: number;
  group: "push" | "pull" | "legs" | "core" | "arms" | "other";
}

export const MUSCLES: Record<MuscleKey, MuscleMeta> = {
  chest: { key: "chest", label: "Chest", short: "CHT", slug: "chest", halfLife: 48, group: "push" },
  shoulders: { key: "shoulders", label: "Shoulders", short: "DLT", slug: "deltoids", halfLife: 46, group: "push" },
  triceps: { key: "triceps", label: "Triceps", short: "TRI", slug: "triceps", halfLife: 42, group: "arms" },
  biceps: { key: "biceps", label: "Biceps", short: "BIC", slug: "biceps", halfLife: 42, group: "arms" },
  forearms: { key: "forearms", label: "Forearms", short: "FRM", slug: "forearm", halfLife: 34, group: "arms" },
  lats: { key: "lats", label: "Lats", short: "LAT", slug: "upper-back", halfLife: 50, group: "pull" },
  "middle back": { key: "middle back", label: "Mid back", short: "MID", slug: "upper-back", halfLife: 50, group: "pull" },
  "lower back": { key: "lower back", label: "Lower back", short: "LOW", slug: "lower-back", halfLife: 72, group: "pull" },
  traps: { key: "traps", label: "Traps", short: "TRP", slug: "trapezius", halfLife: 48, group: "pull" },
  neck: { key: "neck", label: "Neck", short: "NCK", slug: "neck", halfLife: 48, group: "other" },
  abdominals: { key: "abdominals", label: "Abs", short: "ABS", slug: "abs", halfLife: 34, group: "core" },
  glutes: { key: "glutes", label: "Glutes", short: "GLT", slug: "gluteal", halfLife: 56, group: "legs" },
  quadriceps: { key: "quadriceps", label: "Quads", short: "QDS", slug: "quadriceps", halfLife: 60, group: "legs" },
  hamstrings: { key: "hamstrings", label: "Hamstrings", short: "HAM", slug: "hamstring", halfLife: 60, group: "legs" },
  calves: { key: "calves", label: "Calves", short: "CLV", slug: "calves", halfLife: 40, group: "legs" },
  adductors: { key: "adductors", label: "Adductors", short: "ADD", slug: "adductors", halfLife: 48, group: "legs" },
  abductors: { key: "abductors", label: "Abductors", short: "ABD", slug: "gluteal", halfLife: 48, group: "legs" },
};

export const MUSCLE_LIST: MuscleMeta[] = Object.values(MUSCLES);

export const muscleLabel = (key: string): string =>
  MUSCLES[key as MuscleKey]?.label ?? key;

/** Muscle keys that map onto each body slug (for body-map tap → detail). */
export const musclesForSlug = (slug: BodySlug): MuscleKey[] =>
  MUSCLE_LIST.filter((m) => m.slug === slug).map((m) => m.key);

export type FatigueLevel = "ready" | "recovering" | "fatigued" | "overtrained";

export const fatigueLevel = (fatigue: number): FatigueLevel => {
  if (fatigue < 25) return "ready";
  if (fatigue < 50) return "recovering";
  if (fatigue < 75) return "fatigued";
  return "overtrained";
};

export const fatigueColor = (fatigue: number): string => {
  if (fatigue < 25) return "#2E4A43";
  if (fatigue < 50) return "#6FE3C1";
  if (fatigue < 70) return "#FFB020";
  if (fatigue < 85) return "#FF7A3D";
  return "#FF4D4D";
};

export const fatigueText = (fatigue: number): string => {
  const level = fatigueLevel(fatigue);
  return level === "ready"
    ? "Ready"
    : level === "recovering"
      ? "Recovering"
      : level === "fatigued"
        ? "Fatigued"
        : "Overtrained";
};
