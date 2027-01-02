import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type {
  DailyLog,
  FoodLogEntry,
  MeasurementEntry,
  Plan,
  PlanDay,
  Profile,
  RankSnapshot,
  RehabState,
  Routine,
  SessionLog,
  SetEntry,
  SetType,
  WeightEntry,
} from "@shared/domain";

import { computeStrength } from "@/lib/domain/rank";
import { EXERCISE_INDEX } from "@/lib/data/exercises";
import { buildDemoHistory } from "@/lib/store/demo";
import { emptyDailyLog, withSupplement } from "@/lib/domain/wellness";

export const uid = (prefix = "id"): string =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

interface NewSet {
  weightKg: number;
  reps: number;
  rpe: number | null;
  bodyweight?: boolean;
  type?: SetType;
  rir?: number | null;
  note?: string;
}

interface AppState {
  hydrated: boolean;
  profile: Profile | null;
  sessions: SessionLog[];
  activeSession: SessionLog | null;
  plans: Plan[];
  activePlanId: string | null;
  foods: FoodLogEntry[];
  rankHistory: RankSnapshot[];
  weightLog: WeightEntry[];
  dailyLogs: DailyLog[];
  routines: Routine[];
  measurements: MeasurementEntry[];
  rehab: RehabState | null;
  onboardingComplete: boolean;

  setProfile: (profile: Profile) => void;
  patchProfile: (patch: Partial<Profile>) => void;
  logWeight: (kg: number) => void;
  patchDailyLog: (date: string, patch: Partial<Omit<DailyLog, "date">>) => void;
  addWater: (date: string, ml: number) => void;
  toggleSupplement: (date: string, id: string) => void;
  logMeasurements: (input: Omit<MeasurementEntry, "id" | "at">) => void;

  startSession: (input: {
    planId?: string | null;
    dayId?: string | null;
    title: string;
    focus: string;
    exercises: Array<{ exerciseId: string }>;
    rehab?: boolean;
  }) => void;
  addExercise: (exerciseId: string) => void;
  removeExercise: (exerciseId: string) => void;
  logSet: (exerciseId: string, set: NewSet) => void;
  updateSet: (exerciseId: string, setId: string, patch: Partial<SetEntry>) => void;
  deleteSet: (exerciseId: string, setId: string) => void;
  setSessionNotes: (notes: string) => void;
  setEntryNote: (exerciseId: string, note: string) => void;
  toggleSuperset: (exerciseId: string) => void;
  finishSession: () => SessionLog | null;
  discardSession: () => void;

  savePlan: (plan: Plan) => void;
  activatePlan: (planId: string) => void;
  deletePlan: (planId: string) => void;
  saveRoutine: (input: { name: string; focus: string; exerciseIds: string[] }) => void;
  deleteRoutine: (id: string) => void;
  startRoutine: (id: string) => void;

  addFood: (entry: Omit<FoodLogEntry, "id" | "createdAt">) => void;
  removeFood: (id: string) => void;

  startRehab: (protocolId: string) => void;
  setRehabPhase: (index: number) => void;
  logRehabPain: (score: number, note?: string) => void;
  toggleRehabItem: (key: string) => void;
  endRehab: () => void;

  seedDemo: () => void;
  resetAll: () => void;
  setHydrated: (value: boolean) => void;
}

const snapshot = (state: AppState): RankSnapshot[] => {
  if (!state.profile) return state.rankHistory;
  const summary = computeStrength(state.sessions, state.profile, EXERCISE_INDEX, state.rankHistory);
  const last = state.rankHistory[state.rankHistory.length - 1];
  if (summary.score <= 0) return state.rankHistory;
  if (last && last.score === summary.score) return state.rankHistory;
  return [...state.rankHistory, { at: Date.now(), score: summary.score }].slice(-120);
};

const upsertDailyLog = (
  logs: DailyLog[],
  date: string,
  patch: Partial<Omit<DailyLog, "date">>,
): DailyLog[] => {
  const current = logs.find((log) => log.date === date) ?? emptyDailyLog(date);
  return [
    ...logs.filter((log) => log.date !== date),
    { ...current, ...patch, date },
  ].slice(-400);
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      profile: null,
      sessions: [],
      activeSession: null,
      plans: [],
      activePlanId: null,
      foods: [],
      rankHistory: [],
      weightLog: [],
      dailyLogs: [],
      routines: [],
      measurements: [],
      rehab: null,
      onboardingComplete: false,

      setHydrated: (value) => set({ hydrated: value }),

      setProfile: (profile) =>
        set((state) => ({
          profile,
          onboardingComplete: true,
          rankHistory:
            state.rankHistory.length === 0 && state.sessions.length > 0
              ? [{ at: Date.now(), score: computeStrength(state.sessions, profile, EXERCISE_INDEX).score }]
              : state.rankHistory,
        })),

      patchProfile: (patch) =>
        set((state) => (state.profile ? { profile: { ...state.profile, ...patch, updatedAt: Date.now() } } : {})),

      logWeight: (kg) =>
        set((state) => {
          if (!state.profile || !Number.isFinite(kg) || kg <= 0) return {};
          const entry: WeightEntry = { at: Date.now(), kg: Math.round(kg * 10) / 10 };
          const trimmed = state.weightLog.filter((item) => Date.now() - item.at > 6 * 60 * 60 * 1000);
          return {
            weightLog: [...trimmed, entry].slice(-180),
            profile: { ...state.profile, weightKg: entry.kg, updatedAt: Date.now() },
          };
        }),

      patchDailyLog: (date, patch) =>
        set((state) => ({ dailyLogs: upsertDailyLog(state.dailyLogs, date, patch) })),

      addWater: (date, ml) =>
        set((state) => {
          const current = state.dailyLogs.find((log) => log.date === date) ?? emptyDailyLog(date);
          const waterMl = Math.min(10000, Math.max(0, current.waterMl + ml));
          return { dailyLogs: upsertDailyLog(state.dailyLogs, date, { waterMl }) };
        }),

      toggleSupplement: (date, id) =>
        set((state) => {
          const current = state.dailyLogs.find((log) => log.date === date) ?? emptyDailyLog(date);
          const next = withSupplement(current, id, !current.supplements.includes(id));
          return { dailyLogs: upsertDailyLog(state.dailyLogs, date, next) };
        }),

      logMeasurements: (input) => {
        const entry: MeasurementEntry = {
          ...input,
          id: uid("measure"),
          at: Date.now(),
        };
        set((state) => ({ measurements: [...state.measurements, entry].slice(-120) }));
        if (input.weightKg && input.weightKg > 0) get().logWeight(input.weightKg);
      },

      startSession: ({ planId = null, dayId = null, title, focus, exercises, rehab = false }) =>
        set({
          activeSession: {
            id: uid("session"),
            planId,
            dayId,
            title,
            focus,
            startedAt: Date.now(),
            finishedAt: null,
            notes: "",
            rehab,
            entries: exercises.map((exercise) => ({ exerciseId: exercise.exerciseId, sets: [] })),
          },
        }),

      addExercise: (exerciseId) =>
        set((state) => {
          if (!state.activeSession) return {};
          if (state.activeSession.entries.some((entry) => entry.exerciseId === exerciseId)) return {};
          return {
            activeSession: {
              ...state.activeSession,
              entries: [...state.activeSession.entries, { exerciseId, sets: [] }],
            },
          };
        }),

      removeExercise: (exerciseId) =>
        set((state) =>
          state.activeSession
            ? {
                activeSession: {
                  ...state.activeSession,
                  entries: state.activeSession.entries.filter((entry) => entry.exerciseId !== exerciseId),
                },
              }
            : {},
        ),

      logSet: (exerciseId, newSet) =>
        set((state) => {
          if (!state.activeSession) return {};
          const entry: SetEntry = {
            id: uid("set"),
            weightKg: Math.max(0, newSet.weightKg),
            reps: Math.max(0, Math.round(newSet.reps)),
            rpe: newSet.rpe ?? null,
            at: Date.now(),
            bodyweight: newSet.bodyweight ?? false,
            type: newSet.type ?? "working",
            rir: newSet.rir ?? (newSet.rpe == null ? null : Math.max(0, 10 - newSet.rpe)),
            note: newSet.note,
          };
          const exists = state.activeSession.entries.some((item) => item.exerciseId === exerciseId);
          const entries = exists
            ? state.activeSession.entries.map((item) =>
                item.exerciseId === exerciseId ? { ...item, sets: [...item.sets, entry] } : item,
              )
            : [...state.activeSession.entries, { exerciseId, sets: [entry] }];
          return { activeSession: { ...state.activeSession, entries } };
        }),

      updateSet: (exerciseId, setId, patch) =>
        set((state) => {
          if (!state.activeSession) return {};
          return {
            activeSession: {
              ...state.activeSession,
              entries: state.activeSession.entries.map((entry) =>
                entry.exerciseId === exerciseId
                  ? {
                      ...entry,
                      sets: entry.sets.map((item) => (item.id === setId ? { ...item, ...patch } : item)),
                    }
                  : entry,
              ),
            },
          };
        }),

      deleteSet: (exerciseId, setId) =>
        set((state) => {
          if (!state.activeSession) return {};
          return {
            activeSession: {
              ...state.activeSession,
              entries: state.activeSession.entries.map((entry) =>
                entry.exerciseId === exerciseId
                  ? { ...entry, sets: entry.sets.filter((item) => item.id !== setId) }
                  : entry,
              ),
            },
          };
        }),

      setSessionNotes: (notes) =>
        set((state) =>
          state.activeSession
            ? { activeSession: { ...state.activeSession, notes: notes.slice(0, 800) } }
            : {},
        ),

      setEntryNote: (exerciseId, note) =>
        set((state) =>
          state.activeSession
            ? {
                activeSession: {
                  ...state.activeSession,
                  entries: state.activeSession.entries.map((entry) =>
                    entry.exerciseId === exerciseId
                      ? { ...entry, note: note.slice(0, 300) }
                      : entry,
                  ),
                },
              }
            : {},
        ),

      toggleSuperset: (exerciseId) =>
        set((state) => {
          if (!state.activeSession) return {};
          const entries = state.activeSession.entries;
          const index = entries.findIndex((entry) => entry.exerciseId === exerciseId);
          if (index < 0) return {};
          const entry = entries[index];
          if (entry.supersetId) {
            return {
              activeSession: {
                ...state.activeSession,
                entries: entries.map((item) =>
                  item.supersetId === entry.supersetId ? { ...item, supersetId: null } : item,
                ),
              },
            };
          }
          const next = entries[index + 1];
          if (!next) return {};
          const group = uid("ss");
          return {
            activeSession: {
              ...state.activeSession,
              entries: entries.map((item, itemIndex) =>
                itemIndex === index || itemIndex === index + 1
                  ? { ...item, supersetId: group }
                  : item,
              ),
            },
          };
        }),

      finishSession: () => {
        const state = get();
        if (!state.activeSession) return null;
        const finished: SessionLog = {
          ...state.activeSession,
          finishedAt: Date.now(),
          entries: state.activeSession.entries.filter((entry) => entry.sets.length > 0),
        };
        set({ activeSession: null, sessions: [...state.sessions, finished] });
        const withSession = get();
        set({ rankHistory: snapshot(withSession) });
        return finished;
      },

      discardSession: () => set({ activeSession: null }),

      savePlan: (plan) =>
        set((state) => ({
          plans: [plan, ...state.plans.filter((item) => item.id !== plan.id)].slice(0, 20),
        })),

      activatePlan: (planId) =>
        set((state) => ({
          activePlanId: planId,
          plans: state.plans.map((plan) =>
            plan.id === planId
              ? { ...plan, active: true, startedAt: plan.startedAt ?? Date.now() }
              : { ...plan, active: false },
          ),
        })),

      deletePlan: (planId) =>
        set((state) => ({
          plans: state.plans.filter((plan) => plan.id !== planId),
          activePlanId: state.activePlanId === planId ? null : state.activePlanId,
        })),

      saveRoutine: ({ name, focus, exerciseIds }) =>
        set((state) => {
          const unique = Array.from(new Set(exerciseIds)).filter(Boolean);
          if (unique.length === 0) return {};
          const routine: Routine = {
            id: uid("routine"),
            name: name.trim().slice(0, 40) || "My routine",
            focus: focus.slice(0, 60),
            exerciseIds: unique,
            createdAt: Date.now(),
          };
          return { routines: [routine, ...state.routines].slice(0, 40) };
        }),

      deleteRoutine: (id) =>
        set((state) => ({ routines: state.routines.filter((routine) => routine.id !== id) })),

      startRoutine: (id) => {
        const routine = get().routines.find((item) => item.id === id);
        if (!routine) return;
        get().startSession({
          title: routine.name,
          focus: routine.focus || "Saved routine",
          exercises: routine.exerciseIds.map((exerciseId) => ({ exerciseId })),
        });
      },

      addFood: (entry) =>
        set((state) => ({
          foods: [
            { ...entry, id: uid("food"), createdAt: Date.now() },
            ...state.foods,
          ].slice(0, 1200),
        })),

      removeFood: (id) => set((state) => ({ foods: state.foods.filter((entry) => entry.id !== id) })),

      startRehab: (protocolId) =>
        set({
          rehab: {
            protocolId,
            startedAt: Date.now(),
            phaseIndex: 0,
            pain: [],
            completed: {},
          },
        }),

      setRehabPhase: (index) =>
        set((state) => (state.rehab ? { rehab: { ...state.rehab, phaseIndex: Math.max(0, index) } } : {})),

      logRehabPain: (score, note) =>
        set((state) =>
          state.rehab
            ? {
                rehab: {
                  ...state.rehab,
                  pain: [...state.rehab.pain, { at: Date.now(), score, note }].slice(-60),
                },
              }
            : {},
        ),

      toggleRehabItem: (key) =>
        set((state) => {
          if (!state.rehab) return {};
          const completed = { ...state.rehab.completed };
          if (completed[key]) delete completed[key];
          else completed[key] = true;
          return { rehab: { ...state.rehab, completed } };
        }),

      endRehab: () => set({ rehab: null }),

      seedDemo: () => {
        const state = get();
        if (!state.profile) return;
        const demo = buildDemoHistory(state.profile, state.plans);
        set({
          sessions: demo.sessions,
          plans: demo.plans.length ? demo.plans : state.plans,
          activePlanId: demo.plans[0]?.id ?? state.activePlanId,
          foods: demo.foods,
          rankHistory: demo.rankHistory,
          weightLog: Array.from({ length: 7 }).map((_, index) => ({
            at: Date.now() - (6 - index) * 7 * 24 * 60 * 60 * 1000,
            kg: Math.round((state.profile!.weightKg - 2.6 + index * 0.42) * 10) / 10,
          })),
          dailyLogs: Array.from({ length: 7 }).map((_, index) => {
            const date = new Date();
            date.setDate(date.getDate() - (6 - index));
            const key = `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, "0")}-${`${date.getDate()}`.padStart(2, "0")}`;
            return {
              date: key,
              waterMl: 2000 + index * 250,
              caffeineMg: 80 + (index % 3) * 60,
              creatineG: 5,
              supplements: ["creatine", "omega3"],
              sleepHours: 7 + (index % 3) * 0.4,
              steps: 6200 + index * 700,
            };
          }),
          measurements: Array.from({ length: 4 }).map((_, index) => ({
            id: uid("measure"),
            at: Date.now() - (3 - index) * 7 * 24 * 60 * 60 * 1000,
            weightKg: Math.round((state.profile!.weightKg - 1.2 + index * 0.4) * 10) / 10,
            waistCm: Math.round((84 - index * 0.6) * 10) / 10,
            chestCm: Math.round((102 + index * 0.3) * 10) / 10,
            armCm: Math.round((36 + index * 0.15) * 10) / 10,
            thighCm: Math.round((58 + index * 0.2) * 10) / 10,
          })),
          rehab: state.rehab,
        });
      },

      resetAll: () =>
        set({
          profile: null,
          sessions: [],
          activeSession: null,
          plans: [],
          activePlanId: null,
          foods: [],
          rankHistory: [],
          weightLog: [],
          dailyLogs: [],
          routines: [],
          measurements: [],
          rehab: null,
          onboardingComplete: false,
        }),
    }),
    {
      name: "forge-store-v1",
      storage: createJSONStorage(() => AsyncStorage),
      version: 2,
      migrate: (persisted) => {
        const state = persisted as Partial<AppState>;
        return {
          ...state,
          dailyLogs: state.dailyLogs ?? [],
          routines: state.routines ?? [],
          measurements: state.measurements ?? [],
        } as AppState;
      },
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
      partialize: (state) => ({
        profile: state.profile,
        sessions: state.sessions,
        activeSession: state.activeSession,
        plans: state.plans,
        activePlanId: state.activePlanId,
        foods: state.foods,
        rankHistory: state.rankHistory,
        weightLog: state.weightLog,
        dailyLogs: state.dailyLogs,
        routines: state.routines,
        measurements: state.measurements,
        rehab: state.rehab,
        onboardingComplete: state.onboardingComplete,
      }),
    },
  ),
);

export const useProfile = () => useAppStore((state) => state.profile);

export const useActivePlan = (): Plan | null => {
  const plans = useAppStore((state) => state.plans);
  const activePlanId = useAppStore((state) => state.activePlanId);
  return plans.find((plan) => plan.id === activePlanId) ?? plans[0] ?? null;
};

export const nextPlanDay = (plan: Plan | null, sessions: SessionLog[]): PlanDay | null => {
  if (!plan || plan.days.length === 0) return null;
  const last = [...sessions]
    .filter((session) => session.planId === plan.id && session.dayId)
    .sort((a, b) => (b.finishedAt ?? b.startedAt) - (a.finishedAt ?? a.startedAt))[0];
  if (!last?.dayId) return plan.days[0];
  const index = plan.days.findIndex((day) => day.id === last.dayId);
  return plan.days[(index + 1) % plan.days.length];
};
