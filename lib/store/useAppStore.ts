import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type {
  FoodLogEntry,
  Plan,
  PlanDay,
  Profile,
  RankSnapshot,
  RehabState,
  SessionLog,
  SetEntry,
  WeightEntry,
} from "@shared/domain";

import { computeStrength } from "@/lib/domain/rank";
import { EXERCISE_INDEX } from "@/lib/data/exercises";
import { buildDemoHistory } from "@/lib/store/demo";

export const uid = (prefix = "id"): string =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

interface NewSet {
  weightKg: number;
  reps: number;
  rpe: number | null;
  bodyweight?: boolean;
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
  rehab: RehabState | null;
  onboardingComplete: boolean;

  setProfile: (profile: Profile) => void;
  patchProfile: (patch: Partial<Profile>) => void;
  logWeight: (kg: number) => void;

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
  finishSession: () => SessionLog | null;
  discardSession: () => void;

  savePlan: (plan: Plan) => void;
  activatePlan: (planId: string) => void;
  deletePlan: (planId: string) => void;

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
          rehab: null,
          onboardingComplete: false,
        }),
    }),
    {
      name: "forge-store-v1",
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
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
