import type { Exercise, MovementPattern } from "@shared/domain";

import raw from "./exercises.json";

export const EXERCISES = raw as unknown as Exercise[];

export const EXERCISE_INDEX: Record<string, Exercise> = Object.fromEntries(
  EXERCISES.map((exercise) => [exercise.id, exercise]),
);

export const getExercise = (id: string): Exercise | undefined => EXERCISE_INDEX[id];

export const exerciseName = (id: string): string => EXERCISE_INDEX[id]?.name ?? id;

export const rankableExercises = EXERCISES.filter((e) => e.rankLift);

export interface LibraryFilters {
  query?: string;
  muscles?: string[];
  equipment?: string[];
  levels?: string[];
  patterns?: MovementPattern[];
}

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9 ]/g, " ");

export const searchExercises = (filters: LibraryFilters): Exercise[] => {
  const query = filters.query ? normalize(filters.query).trim() : "";
  const tokens = query.split(/\s+/).filter(Boolean);
  return EXERCISES.filter((exercise) => {
    if (filters.muscles?.length) {
      const all = [...exercise.primary, ...exercise.secondary];
      if (!filters.muscles.some((m) => (all as string[]).includes(m))) return false;
    }
    if (filters.equipment?.length && !filters.equipment.includes(exercise.equipment)) return false;
    if (filters.levels?.length && !filters.levels.includes(exercise.level)) return false;
    if (filters.patterns?.length && !filters.patterns.includes(exercise.pattern)) return false;
    if (tokens.length) {
      const haystack = normalize(`${exercise.name} ${exercise.primary.join(" ")} ${exercise.secondary.join(" ")} ${exercise.pattern}`);
      return tokens.every((token) => haystack.includes(token));
    }
    return true;
  });
};

/** Muscle → exercise counts for the library filter rail. */
export const muscleCounts = (): Record<string, number> => {
  const counts: Record<string, number> = {};
  for (const exercise of EXERCISES) {
    for (const muscle of exercise.primary) counts[muscle] = (counts[muscle] ?? 0) + 1;
  }
  return counts;
};

/** A stable, curated selection used on the library home and the plan preview. */
export const featuredExercises = (limit = 8): Exercise[] =>
  EXERCISES.filter((e) => e.rankLift)
    .concat(EXERCISES.filter((e) => e.mechanic === "compound" && !e.rankLift))
    .slice(0, limit);

export const alternativesFor = (exercise: Exercise, limit = 4): Exercise[] =>
  EXERCISES.filter(
    (candidate) =>
      candidate.id !== exercise.id &&
      candidate.pattern === exercise.pattern &&
      candidate.equipment === exercise.equipment,
  )
    .sort((a, b) => (a.level === exercise.level ? -1 : 0) - (b.level === exercise.level ? -1 : 0))
    .slice(0, limit);
