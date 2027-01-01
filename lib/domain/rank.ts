import type {
  Exercise,
  LiftRank,
  Profile,
  RankLift,
  RankSnapshot,
  SessionLog,
  Sex,
  StrengthSummary,
  TierKey,
} from "@shared/domain";

/**
 * Forge strength rating.
 *
 * A set is converted to an estimated 1RM (Epley, reps capped at 30), turned into a load ratio
 * against bodyweight, then adjusted for the lifter's age and bodyweight before being mapped onto
 * a 1–1000 rating with per-lift reference curves. Curves are anchored at four population points
 * (novice 200, intermediate 400, advanced 600, elite 800) and interpolated in log space.
 */

export interface LiftStandard {
  label: string;
  /** ratio at score 200 / 400 / 600 / 800 for a 75 kg, 25–29 year old male */
  ratios: [number, number, number, number];
  /** female reference as a fraction of the male curve */
  femaleScale: number;
  /** load is bodyweight + added weight, so the ratio is (BW + added) / BW */
  bodyweight?: boolean;
  /** fraction of bodyweight moved (push-ups) */
  loadFactor?: number;
  /** whether a logged "weight" is added load rather than total load */
  addedLoad?: boolean;
}

export const LIFT_STANDARDS: Record<RankLift, LiftStandard> = {
  squat: { label: "Back Squat", ratios: [0.75, 1.25, 1.75, 2.25], femaleScale: 0.72 },
  front_squat: { label: "Front Squat", ratios: [0.6, 1.0, 1.4, 1.8], femaleScale: 0.72 },
  bench: { label: "Bench Press", ratios: [0.55, 0.95, 1.35, 1.75], femaleScale: 0.62 },
  incline_bench: { label: "Incline Bench", ratios: [0.45, 0.8, 1.15, 1.5], femaleScale: 0.62 },
  deadlift: { label: "Deadlift", ratios: [1.0, 1.6, 2.2, 2.8], femaleScale: 0.78 },
  romanian_deadlift: { label: "Romanian Deadlift", ratios: [0.7, 1.1, 1.5, 1.9], femaleScale: 0.78 },
  ohp: { label: "Overhead Press", ratios: [0.35, 0.6, 0.85, 1.1], femaleScale: 0.64 },
  row: { label: "Barbell Row", ratios: [0.45, 0.75, 1.05, 1.35], femaleScale: 0.68 },
  pullup: { label: "Pull-up", ratios: [0.9, 1.25, 1.55, 1.8], femaleScale: 0.62, bodyweight: true, addedLoad: true },
  dip: { label: "Dip", ratios: [0.95, 1.3, 1.6, 1.85], femaleScale: 0.62, bodyweight: true, addedLoad: true },
  pushup: { label: "Push-up", ratios: [0.55, 0.8, 1.0, 1.2], femaleScale: 0.72, bodyweight: true, loadFactor: 0.65 },
  hip_thrust: { label: "Hip Thrust", ratios: [1.0, 1.7, 2.3, 2.9], femaleScale: 0.82 },
};

export const TIERS: Array<{ key: TierKey; name: string; min: number; max: number }> = [
  { key: "ember", name: "Ember", min: 1, max: 199 },
  { key: "iron", name: "Iron", min: 200, max: 299 },
  { key: "bronze", name: "Bronze", min: 300, max: 399 },
  { key: "silver", name: "Silver", min: 400, max: 499 },
  { key: "gold", name: "Gold", min: 500, max: 599 },
  { key: "platinum", name: "Platinum", min: 600, max: 699 },
  { key: "diamond", name: "Diamond", min: 700, max: 799 },
  { key: "titan", name: "Titan", min: 800, max: 899 },
  { key: "apex", name: "Apex", min: 900, max: 1000 },
];

export const tierForScore = (score: number): TierKey => {
  if (!Number.isFinite(score) || score <= 0) return "ember";
  if (score >= 1000) return "apex";
  return TIERS.find((t) => score >= t.min && score <= t.max)?.key ?? "ember";
};

export const tierInfo = (key: TierKey) => TIERS.find((t) => t.key === key) ?? TIERS[0];

export const nextTier = (key: TierKey): TierKey | null => {
  const index = TIERS.findIndex((t) => t.key === key);
  return index >= 0 && index < TIERS.length - 1 ? TIERS[index + 1].key : null;
};

/** Epley estimated 1RM, reps capped at 30. */
export const estimate1RM = (weightKg: number, reps: number): number => {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return weightKg;
  const capped = Math.min(reps, 30);
  return weightKg * (1 + capped / 30);
};

const AGE_CURVE: Array<[number, number]> = [
  [14, 0.78],
  [16, 0.86],
  [18, 0.94],
  [20, 1.0],
  [29, 1.0],
  [34, 0.98],
  [39, 0.95],
  [44, 0.91],
  [49, 0.86],
  [54, 0.8],
  [59, 0.73],
  [64, 0.66],
  [69, 0.59],
  [74, 0.52],
  [80, 0.45],
  [90, 0.36],
];

/** Multiplier applied to the reference standard: older lifters need less load for the same score. */
export const ageFactor = (age: number): number => {
  const a = Math.min(Math.max(age, 14), 90);
  for (let i = 1; i < AGE_CURVE.length; i++) {
    const [ageB, factorB] = AGE_CURVE[i];
    const [ageA, factorA] = AGE_CURVE[i - 1];
    if (a <= ageB) {
      const t = (a - ageA) / (ageB - ageA);
      return factorA + (factorB - factorA) * t;
    }
  }
  return 0.36;
};

/** Heavier lifters carry more absolute mass; relative strength is adjusted toward the 75 kg reference. */
export const bodyweightFactor = (bodyweightKg: number): number => {
  const bw = Math.min(Math.max(bodyweightKg, 35), 180);
  return Math.min(Math.max(Math.pow(bw / 75, 0.18), 0.82), 1.25);
};

const anchorRatios = (lift: RankLift, sex: Sex, age: number, bodyweight: number): number[] => {
  const std = LIFT_STANDARDS[lift];
  const scale = sex === "female" ? std.femaleScale : 1;
  return std.ratios.map((r) => r * scale);
};

/**
 * Maps an effective (age- and bodyweight-adjusted) ratio to the 1–1000 rating.
 * Piecewise linear in log-ratio space, clamped at both ends.
 */
export const scoreForRatio = (effectiveRatio: number, anchors: number[]): number => {
  if (!Number.isFinite(effectiveRatio) || effectiveRatio <= 0) return 1;
  const points: Array<[number, number]> = [
    [anchors[0] * 0.35, 60],
    [anchors[0], 200],
    [anchors[1], 400],
    [anchors[2], 600],
    [anchors[3], 800],
    [anchors[3] * 1.18, 940],
    [anchors[3] * 1.4, 1000],
  ];
  if (effectiveRatio <= points[0][0]) {
    return Math.max(1, Math.round((effectiveRatio / points[0][0]) * points[0][1]));
  }
  for (let i = 1; i < points.length; i++) {
    const [rB, sB] = points[i];
    const [rA, sA] = points[i - 1];
    if (effectiveRatio <= rB) {
      const t = (Math.log(effectiveRatio) - Math.log(rA)) / (Math.log(rB) - Math.log(rA));
      return Math.round(sA + (sB - sA) * t);
    }
  }
  return 1000;
};

/** Inverse of scoreForRatio: the effective ratio needed for a rating. */
export const ratioForScore = (score: number, anchors: number[]): number => {
  const points: Array<[number, number]> = [
    [anchors[0] * 0.35, 60],
    [anchors[0], 200],
    [anchors[1], 400],
    [anchors[2], 600],
    [anchors[3], 800],
    [anchors[3] * 1.18, 940],
    [anchors[3] * 1.4, 1000],
  ];
  const clamped = Math.min(Math.max(score, 1), 1000);
  for (let i = 1; i < points.length; i++) {
    const [rB, sB] = points[i];
    const [rA, sA] = points[i - 1];
    if (clamped <= sB) {
      const t = (clamped - sA) / (sB - sA);
      return Math.exp(Math.log(rA) + (Math.log(rB) - Math.log(rA)) * t);
    }
  }
  return points[points.length - 1][0];
};

interface BestSet {
  weightKg: number;
  reps: number;
  e1rm: number;
  at: number;
}

const bestSetFor = (sessions: SessionLog[], exerciseId: string, profile: Profile, lift: RankLift): BestSet | null => {
  const std = LIFT_STANDARDS[lift];
  let best: BestSet | null = null;
  for (const session of sessions) {
    if (session.rehab) continue;
    for (const entry of session.entries) {
      if (entry.exerciseId !== exerciseId) continue;
      for (const set of entry.sets) {
        if (set.reps <= 0) continue;
        const base = std.loadFactor ? profile.weightKg * std.loadFactor : profile.weightKg;
        const added = set.bodyweight ? set.weightKg : std.addedLoad ? set.weightKg : 0;
        const total = std.bodyweight || std.loadFactor ? base + added : set.weightKg;
        if (total <= 0) continue;
        const e1rm = estimate1RM(total, set.reps);
        if (!best || e1rm > best.e1rm) {
          best = { weightKg: total, reps: set.reps, e1rm, at: set.at };
        }
      }
    }
  }
  return best;
};

export const buildLiftRank = (
  lift: RankLift,
  exerciseId: string,
  exerciseName: string,
  best: BestSet,
  profile: Profile,
): LiftRank => {
  const std = LIFT_STANDARDS[lift];
  const bw = profile.weightKg;
  const ratio = best.e1rm / bw;
  const ageF = ageFactor(profile.age);
  const bwF = bodyweightFactor(bw);
  const adjusted = (ratio / ageF) * bwF;
  const anchors = anchorRatios(lift, profile.sex, profile.age, bw);
  const score = scoreForRatio(adjusted, anchors);
  const tier = tierForScore(score);
  const next = nextTier(tier);
  let nextScore: number | null = null;
  let nextWeightKg: number | null = null;
  if (next) {
    nextScore = tierInfo(next).min;
    const targetRatio = (ratioForScore(nextScore, anchors) * ageF) / bwF;
    const targetLoad = targetRatio * bw;
    nextWeightKg = std.addedLoad ? Math.max(0, targetLoad - bw) : targetLoad;
  }
  return {
    lift,
    exerciseId,
    exerciseName,
    bestE1rm: best.e1rm,
    bestWeight: best.weightKg,
    bestReps: best.reps,
    ratio,
    adjustedRatio: adjusted,
    score,
    tier,
    nextTier: next,
    nextScore,
    nextWeightKg,
    updatedAt: best.at,
  };
};

/** All rankable lifts with at least one logged working set, strongest first. */
export const computeLiftRanks = (
  sessions: SessionLog[],
  profile: Profile,
  exerciseIndex: Record<string, Exercise>,
): LiftRank[] => {
  const byLift = new Map<RankLift, LiftRank>();
  for (const session of sessions) {
    if (session.rehab) continue;
    for (const entry of session.entries) {
      const exercise = exerciseIndex[entry.exerciseId];
      const lift = exercise?.rankLift;
      if (!exercise || !lift) continue;
      const best = bestSetFor(sessions, entry.exerciseId, profile, lift);
      if (!best) continue;
      const existing = byLift.get(lift);
      if (existing && existing.bestE1rm >= best.e1rm) continue;
      byLift.set(lift, buildLiftRank(lift, entry.exerciseId, exercise.name, best, profile));
    }
  }
  return [...byLift.values()].sort((a, b) => b.score - a.score);
};

const OVERALL_WEIGHTS = [1, 1, 1, 0.8, 0.6];

export const overallScore = (lifts: LiftRank[]): number => {
  if (lifts.length === 0) return 0;
  const top = lifts.slice(0, OVERALL_WEIGHTS.length);
  const totalWeight = top.reduce((sum, _, i) => sum + OVERALL_WEIGHTS[i], 0);
  const weighted = top.reduce((sum, lift, i) => sum + lift.score * OVERALL_WEIGHTS[i], 0);
  return Math.round(weighted / totalWeight);
};

export const computeStrength = (
  sessions: SessionLog[],
  profile: Profile,
  exerciseIndex: Record<string, Exercise>,
  history: RankSnapshot[] = [],
): StrengthSummary => {
  const lifts = computeLiftRanks(sessions, profile, exerciseIndex);
  const score = overallScore(lifts);
  return {
    score,
    tier: tierForScore(score),
    lifts,
    provisional: lifts.length < 3,
    history,
  };
};
