import { useMemo } from "react";

import type { FoodLogEntry, MacroTargets, MuscleKey } from "@shared/domain";

import { EXERCISE_INDEX } from "@/lib/data/exercises";
import { computeFatigue, computeReadiness, type Readiness } from "@/lib/domain/fatigue";
import { computeStrength } from "@/lib/domain/rank";
import { computeTargets, sumEntries, todayKey } from "@/lib/domain/nutrition";
import { useAppStore } from "@/lib/store/useAppStore";
import type { StrengthSummary } from "@shared/domain";

export const useStrength = (): StrengthSummary => {
  const sessions = useAppStore((state) => state.sessions);
  const profile = useAppStore((state) => state.profile);
  const history = useAppStore((state) => state.rankHistory);
  return useMemo(
    () =>
      profile
        ? computeStrength(sessions, profile, EXERCISE_INDEX, history)
        : { score: 0, tier: "ember" as const, lifts: [], provisional: true, history },
    [sessions, profile, history],
  );
};

export const useFatigue = (): {
  fatigue: Record<MuscleKey, ReturnType<typeof computeFatigue>[MuscleKey]>;
  readiness: Readiness;
} => {
  const sessions = useAppStore((state) => state.sessions);
  return useMemo(() => {
    const fatigue = computeFatigue(sessions, EXERCISE_INDEX);
    return { fatigue, readiness: computeReadiness(fatigue, sessions) };
  }, [sessions]);
};

export const useTargets = (): MacroTargets | null => {
  const profile = useAppStore((state) => state.profile);
  return useMemo(() => (profile ? computeTargets(profile) : null), [profile]);
};

export const useDayEntries = (date = todayKey()): FoodLogEntry[] => {
  const foods = useAppStore((state) => state.foods);
  return useMemo(() => foods.filter((entry) => entry.date === date), [foods, date]);
};

export const useDayTotals = (date = todayKey()) => {
  const entries = useDayEntries(date);
  return useMemo(() => sumEntries(entries), [entries]);
};

export const useWeekSessions = (days = 7) => {
  const sessions = useAppStore((state) => state.sessions);
  return useMemo(() => {
    const cutoff = Date.now() - days * 86400000;
    return sessions.filter((session) => (session.finishedAt ?? session.startedAt) >= cutoff);
  }, [sessions, days]);
};

/** Total working sets per muscle in the last N days. */
export const useWeeklyMuscleSets = (days = 7): Record<string, number> => {
  const sessions = useAppStore((state) => state.sessions);
  return useMemo(() => {
    const cutoff = Date.now() - days * 86400000;
    const counts: Record<string, number> = {};
    for (const session of sessions) {
      if (session.rehab || session.startedAt < cutoff) continue;
      for (const entry of session.entries) {
        const exercise = EXERCISE_INDEX[entry.exerciseId];
        if (!exercise) continue;
        const sets = entry.sets.filter((set) => set.reps > 0).length;
        for (const muscle of exercise.primary) counts[muscle] = (counts[muscle] ?? 0) + sets;
        for (const muscle of exercise.secondary) counts[muscle] = (counts[muscle] ?? 0) + sets * 0.5;
      }
    }
    return counts;
  }, [sessions, days]);
};
