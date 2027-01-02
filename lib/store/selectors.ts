import { useMemo } from "react";

import type { DailyLog, FoodLogEntry, MacroTargets, MeasurementEntry, MuscleKey, Routine, SessionLog } from "@shared/domain";

import { EXERCISE_INDEX } from "@/lib/data/exercises";
import { computeFatigue, computeReadiness, type Readiness } from "@/lib/domain/fatigue";
import { computeStrength } from "@/lib/domain/rank";
import { computeTargets, sumEntries, todayKey } from "@/lib/domain/nutrition";
import { emptyDailyLog } from "@/lib/domain/wellness";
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
        const sets = entry.sets.filter((set) => set.reps > 0 && set.type !== "warmup").length;
        for (const muscle of exercise.primary) counts[muscle] = (counts[muscle] ?? 0) + sets;
        for (const muscle of exercise.secondary) counts[muscle] = (counts[muscle] ?? 0) + sets * 0.5;
      }
    }
    return counts;
  }, [sessions, days]);
};

const EMPTY_LOG = (date: string): DailyLog => emptyDailyLog(date);

export const useDailyLog = (date = todayKey()): DailyLog => {
  const logs = useAppStore((state) => state.dailyLogs);
  return useMemo(() => logs.find((log) => log.date === date) ?? EMPTY_LOG(date), [logs, date]);
};

export const useRoutines = (): Routine[] => useAppStore((state) => state.routines);

export const useMeasurements = (): MeasurementEntry[] => useAppStore((state) => state.measurements);

export interface ExerciseHistoryEntry {
  session: SessionLog;
  sets: SessionLog["entries"][number]["sets"];
}

export const useExerciseHistory = (exerciseId: string): ExerciseHistoryEntry[] => {
  const sessions = useAppStore((state) => state.sessions);
  return useMemo(
    () =>
      sessions
        .filter((session) => session.entries.some((entry) => entry.exerciseId === exerciseId))
        .sort((a, b) => (a.finishedAt ?? a.startedAt) - (b.finishedAt ?? b.startedAt))
        .map((session) => ({
          session,
          sets: session.entries.find((entry) => entry.exerciseId === exerciseId)?.sets ?? [],
        }))
        .filter((item) => item.sets.length > 0),
    [sessions, exerciseId],
  );
};
