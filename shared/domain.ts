/**
 * Domain types shared by the mobile client and the AI server routes.
 * Everything here is plain JSON so it can cross the tRPC boundary unchanged.
 */

export type Sex = "male" | "female";
export type Goal = "build_muscle" | "lose_fat" | "get_stronger" | "recomp" | "general_health";
export type Experience = "beginner" | "intermediate" | "advanced";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "very" | "extra";
export type UnitSystem = "metric" | "imperial";
export type EquipmentKey =
  | "barbell"
  | "dumbbell"
  | "machine"
  | "cable"
  | "bodyweight"
  | "kettlebell"
  | "bands"
  | "other";

export type MuscleKey =
  | "chest"
  | "shoulders"
  | "abdominals"
  | "biceps"
  | "triceps"
  | "lats"
  | "middle back"
  | "lower back"
  | "traps"
  | "neck"
  | "forearms"
  | "glutes"
  | "quadriceps"
  | "hamstrings"
  | "calves"
  | "adductors"
  | "abductors";

export type MovementPattern =
  | "squat"
  | "hinge"
  | "lunge"
  | "horizontal_push"
  | "vertical_push"
  | "horizontal_pull"
  | "vertical_pull"
  | "shoulders"
  | "arms_biceps"
  | "arms_triceps"
  | "core"
  | "calves"
  | "forearms"
  | "neck"
  | "carry"
  | "legs_accessory"
  | "conditioning"
  | "mobility"
  | "other";

export type RankLift =
  | "squat"
  | "front_squat"
  | "bench"
  | "incline_bench"
  | "deadlift"
  | "romanian_deadlift"
  | "ohp"
  | "row"
  | "pullup"
  | "dip"
  | "pushup"
  | "hip_thrust";

export type TierKey =
  | "ember"
  | "iron"
  | "bronze"
  | "silver"
  | "gold"
  | "platinum"
  | "diamond"
  | "titan"
  | "apex";

export interface Exercise {
  id: string;
  name: string;
  equipment: EquipmentKey;
  level: Experience;
  category: string;
  mechanic: "compound" | "isolation";
  force: "push" | "pull" | "static" | null;
  primary: MuscleKey[];
  secondary: MuscleKey[];
  pattern: MovementPattern;
  rankLift: RankLift | null;
  image: string | null;
  steps: string[];
}

export interface WeightEntry {
  at: number;
  kg: number;
}

export type SetType = "warmup" | "working" | "failure" | "drop";

/**
 * A daily wellness diary. Kept separate from food entries so a missed day still has a
 * well-defined water/caffeine/supplement state.
 */
export interface DailyLog {
  date: string;
  waterMl: number;
  caffeineMg: number;
  creatineG: number;
  supplements: string[];
  sleepHours: number | null;
  steps: number | null;
}

/** A reusable workout template saved from a session. */
export interface Routine {
  id: string;
  name: string;
  focus: string;
  exerciseIds: string[];
  createdAt: number;
}

/** Optional tape measurements, all in centimetres. */
export interface MeasurementEntry {
  id: string;
  at: number;
  weightKg?: number;
  waistCm?: number;
  chestCm?: number;
  armCm?: number;
  thighCm?: number;
  hipsCm?: number;
}

export interface Profile {
  name: string;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  goal: Goal;
  experience: Experience;
  daysPerWeek: number;
  sessionMinutes: number;
  equipment: EquipmentKey[];
  activity: ActivityLevel;
  injuries: string[];
  unitSystem: UnitSystem;
  createdAt: number;
  updatedAt: number;
}

export interface SetEntry {
  id: string;
  weightKg: number;
  reps: number;
  rpe: number | null;
  at: number;
  /** true when the logged weight is added load on top of bodyweight */
  bodyweight: boolean;
  /** Missing on older logs; treated as a working set. */
  type?: SetType;
  /** Optional reps-in-reserve; derived from RPE when absent. */
  rir?: number | null;
  note?: string;
}

export interface SessionEntry {
  exerciseId: string;
  sets: SetEntry[];
  note?: string;
  /** Shared by two or more entries when the user pairs a superset. */
  supersetId?: string | null;
}

export interface SessionLog {
  id: string;
  planId: string | null;
  dayId: string | null;
  title: string;
  focus: string;
  startedAt: number;
  finishedAt: number | null;
  entries: SessionEntry[];
  notes: string;
  rehab: boolean;
}

export interface PlanExercise {
  exerciseId: string;
  sets: number;
  reps: string;
  rpe: number;
  restSec: number;
  note: string;
}

export interface PlanDay {
  id: string;
  label: string;
  focus: string;
  exercises: PlanExercise[];
  rationale: string;
  estimatedMinutes: number;
}

export interface Plan {
  id: string;
  name: string;
  goal: Goal;
  weeks: number;
  daysPerWeek: number;
  days: PlanDay[];
  rationale: string;
  source: "ai" | "engine";
  createdAt: number;
  startedAt: number | null;
  active: boolean;
}

export interface FoodItem {
  id: string;
  name: string;
  category: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  servingGrams: number;
  servingLabel: string;
}

export type MealSlot = "breakfast" | "lunch" | "dinner" | "snack";

export interface FoodLogEntry {
  id: string;
  date: string;
  meal: MealSlot;
  name: string;
  foodId: string | null;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  source: "database" | "custom" | "ai";
  createdAt: number;
}

export interface MacroTargets {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  bmr: number;
  tdee: number;
}

export interface RehabExercise {
  name: string;
  exerciseId?: string;
  dose: string;
  note?: string;
}

export interface RehabPhase {
  id: string;
  name: string;
  weeks: string;
  goals: string[];
  exercises: RehabExercise[];
  criteria: string[];
}

export interface RehabProtocol {
  id: string;
  name: string;
  area: string;
  summary: string;
  typicalWeeks: string;
  frequency: string;
  phases: RehabPhase[];
  redFlags: string[];
  returnToTraining: string;
}

export interface RehabPainEntry {
  at: number;
  score: number;
  note?: string;
}

export interface RehabState {
  protocolId: string;
  startedAt: number;
  phaseIndex: number;
  pain: RehabPainEntry[];
  completed: Record<string, boolean>;
}

export interface LiftRank {
  lift: RankLift;
  exerciseId: string;
  exerciseName: string;
  bestE1rm: number;
  bestWeight: number;
  bestReps: number;
  ratio: number;
  adjustedRatio: number;
  score: number;
  tier: TierKey;
  nextTier: TierKey | null;
  nextScore: number | null;
  nextWeightKg: number | null;
  updatedAt: number;
}

export interface RankSnapshot {
  at: number;
  score: number;
}

export interface StrengthSummary {
  score: number;
  tier: TierKey;
  lifts: LiftRank[];
  provisional: boolean;
  history: RankSnapshot[];
}

export interface PlanRequest {
  profile: Profile;
  weeks: number;
  notes: string;
  fatigue: Record<string, number>;
}

export interface AiPlanExercise {
  exerciseId: string;
  sets: number;
  reps: string;
  rpe: number;
  restSec: number;
  note: string;
}

export interface AiPlanDay {
  label: string;
  focus: string;
  rationale: string;
  exercises: AiPlanExercise[];
}

export interface AiPlanResponse {
  name: string;
  rationale: string;
  days: AiPlanDay[];
}

export interface AiMealItem {
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}
