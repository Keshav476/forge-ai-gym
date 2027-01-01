import type {
  AiPlanDay,
  AiPlanResponse,
  Exercise,
  Experience,
  Goal,
  MovementPattern,
  Plan,
  PlanDay,
  PlanExercise,
  Profile,
} from "@shared/domain";

/**
 * Plan engine.
 * Chooses a split from training days, fills movement-pattern slots from the library, filters by
 * equipment, experience and injuries, then applies goal-specific set/rep/RPE/rest schemes.
 * The same engine repairs and validates AI-generated plans.
 */

export const EQUIPMENT_LABEL: Record<string, string> = {
  barbell: "Barbell",
  dumbbell: "Dumbbells",
  machine: "Machines",
  cable: "Cables",
  bodyweight: "Bodyweight",
  kettlebell: "Kettlebells",
  bands: "Bands",
  other: "Other",
};

export const PATTERN_LABEL: Record<MovementPattern, string> = {
  squat: "Squat",
  hinge: "Hinge",
  lunge: "Lunge",
  horizontal_push: "Horizontal push",
  vertical_push: "Vertical push",
  horizontal_pull: "Horizontal pull",
  vertical_pull: "Vertical pull",
  shoulders: "Shoulders",
  arms_biceps: "Biceps",
  arms_triceps: "Triceps",
  core: "Core",
  calves: "Calves",
  forearms: "Grip",
  neck: "Neck",
  carry: "Carry",
  legs_accessory: "Legs accessory",
  conditioning: "Conditioning",
  mobility: "Mobility",
  other: "Other",
};

const INJURY_BLOCKS: Record<string, MovementPattern[]> = {
  shoulder: ["vertical_push", "shoulders"],
  "lower back": ["hinge", "carry"],
  knee: ["lunge"],
  elbow: ["arms_biceps", "arms_triceps"],
  wrist: ["forearms", "carry"],
  hip: ["lunge"],
  ankle: ["calves", "conditioning"],
  neck: ["neck", "shoulders"],
};

const LEVEL_RANK: Record<Experience, number> = { beginner: 0, intermediate: 1, advanced: 2 };

export const availableEquipment = (profile: Profile): Set<string> => {
  const set = new Set(profile.equipment);
  set.add("bodyweight");
  return set;
};

export const isExerciseAllowed = (exercise: Exercise, profile: Profile): boolean => {
  if (!availableEquipment(profile).has(exercise.equipment)) return false;
  if (LEVEL_RANK[exercise.level] > LEVEL_RANK[profile.experience]) return false;
  const blocked = new Set<MovementPattern>();
  for (const injury of profile.injuries) {
    for (const pattern of INJURY_BLOCKS[injury] ?? []) blocked.add(pattern);
  }
  return !blocked.has(exercise.pattern);
};

interface SplitDay {
  label: string;
  focus: string;
  patterns: Array<{ pattern: MovementPattern; sets: number; priority: number }>;
}

const splitFor = (days: number, experience: Experience): SplitDay[] => {
  const fullBodyA: SplitDay = {
    label: "Full body A",
    focus: "Squat · Push · Pull",
    patterns: [
      { pattern: "squat", sets: 4, priority: 3 },
      { pattern: "horizontal_push", sets: 4, priority: 3 },
      { pattern: "horizontal_pull", sets: 3, priority: 2 },
      { pattern: "hinge", sets: 3, priority: 2 },
      { pattern: "core", sets: 3, priority: 1 },
    ],
  };
  const fullBodyB: SplitDay = {
    label: "Full body B",
    focus: "Hinge · Vertical push · Vertical pull",
    patterns: [
      { pattern: "hinge", sets: 4, priority: 3 },
      { pattern: "vertical_push", sets: 4, priority: 3 },
      { pattern: "vertical_pull", sets: 3, priority: 2 },
      { pattern: "lunge", sets: 3, priority: 2 },
      { pattern: "arms_triceps", sets: 3, priority: 1 },
    ],
  };
  const fullBodyC: SplitDay = {
    label: "Full body C",
    focus: "Lunge · Incline · Row",
    patterns: [
      { pattern: "lunge", sets: 3, priority: 3 },
      { pattern: "horizontal_push", sets: 4, priority: 3 },
      { pattern: "horizontal_pull", sets: 3, priority: 2 },
      { pattern: "arms_biceps", sets: 3, priority: 1 },
      { pattern: "core", sets: 3, priority: 1 },
    ],
  };

  const upper: SplitDay = {
    label: "Upper",
    focus: "Chest · Back · Shoulders · Arms",
    patterns: [
      { pattern: "horizontal_push", sets: 4, priority: 3 },
      { pattern: "horizontal_pull", sets: 4, priority: 3 },
      { pattern: "vertical_push", sets: 3, priority: 2 },
      { pattern: "vertical_pull", sets: 3, priority: 2 },
      { pattern: "arms_triceps", sets: 3, priority: 1 },
      { pattern: "arms_biceps", sets: 3, priority: 1 },
    ],
  };
  const lower: SplitDay = {
    label: "Lower",
    focus: "Quads · Hams · Glutes · Core",
    patterns: [
      { pattern: "squat", sets: 4, priority: 3 },
      { pattern: "hinge", sets: 4, priority: 3 },
      { pattern: "legs_accessory", sets: 3, priority: 2 },
      { pattern: "calves", sets: 3, priority: 1 },
      { pattern: "core", sets: 3, priority: 1 },
    ],
  };
  const push: SplitDay = {
    label: "Push",
    focus: "Chest · Shoulders · Triceps",
    patterns: [
      { pattern: "horizontal_push", sets: 4, priority: 3 },
      { pattern: "vertical_push", sets: 3, priority: 3 },
      { pattern: "shoulders", sets: 3, priority: 2 },
      { pattern: "arms_triceps", sets: 3, priority: 2 },
      { pattern: "core", sets: 3, priority: 1 },
    ],
  };
  const pull: SplitDay = {
    label: "Pull",
    focus: "Lats · Mid back · Biceps",
    patterns: [
      { pattern: "vertical_pull", sets: 4, priority: 3 },
      { pattern: "horizontal_pull", sets: 4, priority: 3 },
      { pattern: "shoulders", sets: 3, priority: 1 },
      { pattern: "arms_biceps", sets: 3, priority: 2 },
      { pattern: "core", sets: 3, priority: 1 },
    ],
  };
  const legs: SplitDay = {
    label: "Legs",
    focus: "Quads · Hams · Glutes · Calves",
    patterns: [
      { pattern: "squat", sets: 4, priority: 3 },
      { pattern: "hinge", sets: 4, priority: 3 },
      { pattern: "lunge", sets: 3, priority: 2 },
      { pattern: "calves", sets: 3, priority: 2 },
      { pattern: "core", sets: 3, priority: 1 },
    ],
  };

  if (days <= 2) return [fullBodyA, fullBodyB];
  if (days === 3) {
    return experience === "beginner" ? [fullBodyA, fullBodyB, fullBodyC] : [push, pull, legs];
  }
  if (days === 4) return [upper, lower, upper, lower];
  if (days === 5) return [upper, lower, push, pull, legs];
  return [push, pull, legs, upper, lower, legs];
};

interface Scheme {
  reps: string;
  repTarget: number;
  rpe: number;
  restSec: number;
  accessorySets: number;
  mainSets: number;
}

export const schemeFor = (goal: Goal, experience: Experience): Scheme => {
  const base: Scheme =
    goal === "get_stronger"
      ? { reps: "4-6", repTarget: 5, rpe: 8, restSec: 180, accessorySets: 3, mainSets: 4 }
      : goal === "build_muscle"
        ? { reps: "8-12", repTarget: 10, rpe: 8, restSec: 90, accessorySets: 3, mainSets: 4 }
        : goal === "lose_fat"
          ? { reps: "10-15", repTarget: 12, rpe: 7.5, restSec: 60, accessorySets: 2, mainSets: 3 }
          : goal === "recomp"
            ? { reps: "6-10", repTarget: 8, rpe: 8, restSec: 105, accessorySets: 3, mainSets: 3 }
            : { reps: "8-12", repTarget: 10, rpe: 7.5, restSec: 90, accessorySets: 2, mainSets: 3 };
  if (experience === "beginner") {
    return { ...base, mainSets: Math.min(base.mainSets, 3), accessorySets: Math.min(base.accessorySets, 2) };
  }
  return base;
};

const pickExercise = (
  candidates: Exercise[],
  used: Set<string>,
  pattern: MovementPattern,
  level: Experience,
): Exercise | null => {
  const pool = candidates.filter((e) => e.pattern === pattern && !used.has(e.id));
  if (pool.length === 0) return null;
  const score = (e: Exercise) => {
    let s = 0;
    if (e.mechanic === "compound") s += 4;
    if (e.level === level) s += 2;
    if (e.rankLift) s += 3;
    if (e.equipment === "barbell") s += 2;
    if (e.equipment === "machine") s += 1;
    s += Math.min(e.primary.length, 3) * 0.5;
    return s;
  };
  return [...pool].sort((a, b) => score(b) - score(a))[0];
};

const estimateMinutes = (exercises: PlanExercise[]): number => {
  const total = exercises.reduce((sum, ex) => sum + ex.sets * (ex.restSec + 35), 0);
  return Math.max(20, Math.round(total / 60) + 8);
};

const dayId = (index: number, label: string) =>
  `d${index + 1}-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

export interface BuildPlanOptions {
  weeks?: number;
  name?: string;
  rationale?: string;
  source?: "ai" | "engine";
}

export const buildPlan = (
  profile: Profile,
  exercises: Exercise[],
  options: BuildPlanOptions = {},
): Plan => {
  const allowed = exercises.filter((e) => isExerciseAllowed(e, profile));
  const scheme = schemeFor(profile.goal, profile.experience);
  const split = splitFor(Math.min(Math.max(profile.daysPerWeek, 2), 6), profile.experience);
  const maxExercises = profile.sessionMinutes <= 45 ? 4 : profile.sessionMinutes <= 60 ? 5 : 6;
  const used = new Set<string>();

  const days: PlanDay[] = split.map((day, index) => {
    const chosen: PlanExercise[] = [];
    const slots = [...day.patterns].sort((a, b) => b.priority - a.priority).slice(0, maxExercises);
    for (const slot of slots) {
      const exercise = pickExercise(allowed, used, slot.pattern, profile.experience);
      if (!exercise) continue;
      used.add(exercise.id);
      const isMain = slot.priority >= 3;
      chosen.push({
        exerciseId: exercise.id,
        sets: isMain ? Math.min(slot.sets, scheme.mainSets) : Math.min(slot.sets, scheme.accessorySets),
        reps: scheme.reps,
        rpe: scheme.rpe,
        restSec: isMain ? scheme.restSec : Math.round(scheme.restSec * 0.7),
        note: isMain ? "Top set of the day — log the load you actually hit." : "Controlled reps, leave one in reserve.",
      });
    }
    // Fill short days from remaining compound patterns so a session is never empty.
    if (chosen.length < 3) {
      for (const pattern of ["horizontal_push", "horizontal_pull", "squat", "hinge", "core"] as MovementPattern[]) {
        if (chosen.length >= 3) break;
        const exercise = pickExercise(allowed, used, pattern, profile.experience);
        if (!exercise) continue;
        used.add(exercise.id);
        chosen.push({
          exerciseId: exercise.id,
          sets: 3,
          reps: scheme.reps,
          rpe: scheme.rpe,
          restSec: scheme.restSec,
          note: "Fill-in movement.",
        });
      }
    }
    return {
      id: dayId(index, day.label),
      label: day.label,
      focus: day.focus,
      exercises: chosen,
      rationale: `${day.label} pairs ${day.patterns[0].pattern.replace(/_/g, " ")} first while you are freshest, then accumulates volume through ${day.focus.toLowerCase()}.`,
      estimatedMinutes: estimateMinutes(chosen),
    };
  });

  const injuryNote =
    profile.injuries.length > 0
      ? ` Movements that load your ${profile.injuries.join(", ")} are excluded; substitute pain-free options and keep those sessions at RPE 7.`
      : "";
  const rationale =
    options.rationale ??
    `${profile.daysPerWeek}-day ${profile.experience} split built for ${profile.goal.replace(/_/g, " ")}. ` +
      `${scheme.mainSets} sets on main lifts at RPE ${scheme.rpe} with ${scheme.restSec}s rest, ${scheme.reps} reps. ` +
      `Progression: add 2.5 kg (or one rep) when you hit the top of the rep range at the prescribed RPE.${injuryNote}`;

  return {
    id: `plan-${Date.now().toString(36)}`,
    name: options.name ?? `${profile.daysPerWeek}-Day ${split[0].label} Block`,
    goal: profile.goal,
    weeks: options.weeks ?? 6,
    daysPerWeek: days.length,
    days,
    rationale,
    source: options.source ?? "engine",
    createdAt: Date.now(),
    startedAt: null,
    active: false,
  };
};

/** Repairs AI output against the real library, then falls back per-day when needed. */
export const validateAiPlan = (
  ai: AiPlanResponse,
  profile: Profile,
  exercises: Exercise[],
  weeks: number,
): Plan => {
  const index = new Map(exercises.map((e) => [e.id, e]));
  const fallback = buildPlan(profile, exercises, { weeks });
  const days: PlanDay[] = [];

  const rawDays: AiPlanDay[] = Array.isArray(ai?.days) ? ai.days.slice(0, 6) : [];
  rawDays.forEach((rawDay, index_) => {
    const chosen: PlanExercise[] = [];
    const used = new Set<string>();
    for (const item of rawDay.exercises ?? []) {
      const exercise = index.get(item.exerciseId);
      if (!exercise || used.has(exercise.id) || !isExerciseAllowed(exercise, profile)) continue;
      used.add(exercise.id);
      const sets = Math.min(Math.max(Math.round(item.sets) || 3, 1), 6);
      const reps = typeof item.reps === "string" && item.reps.length <= 8 ? item.reps : "8-12";
      const rpe = Math.min(Math.max(Number(item.rpe) || 8, 5), 10);
      const restSec = Math.min(Math.max(Math.round(item.restSec) || 90, 30), 300);
      chosen.push({ exerciseId: exercise.id, sets, reps, rpe, restSec, note: String(item.note ?? "").slice(0, 120) });
      if (chosen.length >= 7) break;
    }
    if (chosen.length < 3) return; // repaired below
    days.push({
      id: dayId(days.length, rawDay.label || `Day ${index_ + 1}`),
      label: String(rawDay.label || `Day ${index_ + 1}`).slice(0, 28),
      focus: String(rawDay.focus || "Full body").slice(0, 48),
      exercises: chosen,
      rationale: String(rawDay.rationale || "").slice(0, 220),
      estimatedMinutes: estimateMinutes(chosen),
    });
  });

  while (days.length < Math.max(2, Math.min(profile.daysPerWeek, 6))) {
    const replacement = fallback.days[days.length % fallback.days.length];
    days.push({ ...replacement, id: dayId(days.length, replacement.label) });
  }

  return {
    id: `plan-${Date.now().toString(36)}`,
    name: String(ai?.name || fallback.name).slice(0, 44),
    goal: profile.goal,
    weeks,
    daysPerWeek: days.length,
    days,
    rationale: String(ai?.rationale || fallback.rationale).slice(0, 600),
    source: "ai",
    createdAt: Date.now(),
    startedAt: null,
    active: false,
  };
};

/** Compact catalog for the AI prompt: only legal, useful candidates. */
export const promptCatalog = (profile: Profile, exercises: Exercise[], limit = 140) => {
  const allowed = exercises.filter(
    (e) => isExerciseAllowed(e, profile) && e.pattern !== "mobility" && e.pattern !== "conditioning",
  );
  const ranked = [...allowed].sort((a, b) => {
    const score = (e: Exercise) =>
      (e.mechanic === "compound" ? 2 : 0) + (e.rankLift ? 3 : 0) + (e.level === profile.experience ? 1 : 0);
    return score(b) - score(a);
  });
  return ranked.slice(0, limit).map((e) => ({
    id: e.id,
    n: e.name,
    p: e.pattern,
    eq: e.equipment,
    lv: e.level,
    m: e.primary.join("/"),
  }));
};
