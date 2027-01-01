import { describe, expect, it } from "vitest";

import type { Profile, SessionLog } from "@shared/domain";

import { EXERCISES, EXERCISE_INDEX } from "@/lib/data/exercises";
import { adjustPlanLocally, profileFromInstruction } from "@/lib/domain/adjust";
import { buildPlan, isExerciseAllowed } from "@/lib/domain/plan";
import { computeFatigue, computeReadiness } from "@/lib/domain/fatigue";
import { computeTargets, sumEntries } from "@/lib/domain/nutrition";
import {
  ageFactor,
  bodyweightFactor,
  computeStrength,
  estimate1RM,
  scoreForRatio,
  tierForScore,
  LIFT_STANDARDS,
} from "@/lib/domain/rank";

const profile = (patch: Partial<Profile> = {}): Profile => ({
  name: "Test",
  sex: "male",
  age: 28,
  heightCm: 178,
  weightKg: 80,
  goal: "build_muscle",
  experience: "intermediate",
  daysPerWeek: 4,
  sessionMinutes: 60,
  equipment: ["barbell", "dumbbell", "bodyweight"],
  activity: "moderate",
  injuries: [],
  unitSystem: "metric",
  createdAt: Date.now(),
  updatedAt: Date.now(),
  ...patch,
});

const session = (entries: SessionLog["entries"], patch: Partial<SessionLog> = {}): SessionLog => ({
  id: `s-${Math.random().toString(36).slice(2, 8)}`,
  planId: null,
  dayId: null,
  title: "Test",
  focus: "chest",
  startedAt: Date.now() - 60 * 60 * 1000,
  finishedAt: Date.now() - 30 * 60 * 1000,
  entries,
  notes: "",
  rehab: false,
  ...patch,
});

describe("rank engine", () => {
  it("estimates 1RM with Epley and caps high reps", () => {
    expect(estimate1RM(100, 5)).toBeCloseTo(116.7, 1);
    expect(estimate1RM(100, 1)).toBeCloseTo(100, 1);
    expect(estimate1RM(0, 5)).toBe(0);
    expect(estimate1RM(100, 40)).toBe(estimate1RM(100, 30));
    expect(estimate1RM(100, 30)).toBeCloseTo(200, 1);
  });

  it("maps scores onto the nine tiers", () => {
    expect(tierForScore(0)).toBe("ember");
    expect(tierForScore(199)).toBe("ember");
    expect(tierForScore(200)).toBe("iron");
    expect(tierForScore(500)).toBe("gold");
    expect(tierForScore(1000)).toBe("apex");
  });

  it("increases monotonically with the ratio", () => {
    const anchors = LIFT_STANDARDS.squat.ratios;
    expect(scoreForRatio(0.5, anchors)).toBeLessThan(scoreForRatio(1, anchors));
    expect(scoreForRatio(1, anchors)).toBeLessThan(scoreForRatio(2, anchors));
    expect(scoreForRatio(2.5, anchors)).toBeLessThanOrEqual(1000);
  });

  it("scales the standard for age and bodyweight", () => {
    expect(ageFactor(25)).toBeGreaterThan(ageFactor(55));
    expect(ageFactor(90)).toBeLessThan(ageFactor(25));
    expect(bodyweightFactor(95)).toBeGreaterThan(bodyweightFactor(60));
    expect(bodyweightFactor(200)).toBeLessThanOrEqual(1.25);
  });

  it("stays provisional under three lifts and scores a full session otherwise", () => {
    const bench = "Barbell_Bench_Press_-_Medium_Grip";
    const squat = "Barbell_Squat";
    const deadlift = "Barbell_Deadlift";
    const single = computeStrength([session([{ exerciseId: bench, sets: [{ id: "1", weightKg: 100, reps: 5, rpe: 8, at: Date.now(), bodyweight: false }] }])], profile(), EXERCISE_INDEX);
    expect(single.provisional).toBe(true);
    expect(single.score).toBeGreaterThan(0);

    const full = computeStrength(
      [
        session([
          { exerciseId: squat, sets: [{ id: "1", weightKg: 140, reps: 5, rpe: 8, at: Date.now(), bodyweight: false }] },
          { exerciseId: bench, sets: [{ id: "2", weightKg: 100, reps: 5, rpe: 8, at: Date.now(), bodyweight: false }] },
          { exerciseId: deadlift, sets: [{ id: "3", weightKg: 180, reps: 3, rpe: 8, at: Date.now(), bodyweight: false }] },
        ]),
      ],
      profile(),
      EXERCISE_INDEX,
    );
    expect(full.provisional).toBe(false);
    expect(full.lifts).toHaveLength(3);
    expect(full.score).toBeGreaterThan(0);
    expect(full.score).toBeLessThanOrEqual(1000);
  });
});

describe("fatigue engine", () => {
  const bench = "Barbell_Bench_Press_-_Medium_Grip";

  it("loads the trained muscles and decays over time", () => {
    const now = Date.now();
    const log = session([{ exerciseId: bench, sets: [1, 2, 3].map((index) => ({ id: `${index}`, weightKg: 90, reps: 8, rpe: 9, at: now, bodyweight: false })) }], {
      startedAt: now - 30 * 60 * 1000,
      finishedAt: now - 10 * 60 * 1000,
    });
    const fresh = computeFatigue([log], EXERCISE_INDEX, now);
    const later = computeFatigue([log], EXERCISE_INDEX, now + 72 * 3600 * 1000);
    expect(fresh.chest.fatigue).toBeGreaterThan(20);
    expect(fresh.chest.fatigue).toBeLessThanOrEqual(100);
    expect(later.chest.fatigue).toBeLessThan(fresh.chest.fatigue);
    expect(fresh.chest.hoursToReady).toBeGreaterThan(0);
  });

  it("returns readiness inside 0–100 and flags trained muscles", () => {
    const now = Date.now();
    const log = session([{ exerciseId: bench, sets: [{ id: "1", weightKg: 90, reps: 8, rpe: 9, at: now, bodyweight: false }] }]);
    const fatigue = computeFatigue([log], EXERCISE_INDEX, now);
    const readiness = computeReadiness(fatigue, [log], now);
    expect(readiness.score).toBeGreaterThanOrEqual(0);
    expect(readiness.score).toBeLessThanOrEqual(100);
    expect(readiness.systemic).toBeGreaterThanOrEqual(0);
    expect(readiness.ready).not.toContain("chest");
  });
});

describe("nutrition engine", () => {
  it("computes a higher intake when building and lower when cutting", () => {
    const build = computeTargets(profile({ goal: "build_muscle" }));
    const cut = computeTargets(profile({ goal: "lose_fat" }));
    expect(build.kcal).toBeGreaterThan(cut.kcal);
    expect(build.protein / 80).toBeGreaterThanOrEqual(1.6);
    expect(build.protein / 80).toBeLessThanOrEqual(2.4);
    expect(build.carbs).toBeGreaterThan(0);
    expect(build.fat).toBeGreaterThan(0);
  });

  it("sums logged entries", () => {
    const totals = sumEntries([
      { id: "1", date: "2027-01-01", meal: "lunch", name: "Rice", foodId: null, grams: 200, kcal: 260, protein: 5, carbs: 56, fat: 1, source: "database", createdAt: Date.now() },
      { id: "2", date: "2027-01-01", meal: "dinner", name: "Chicken", foodId: null, grams: 150, kcal: 250, protein: 46, carbs: 0, fat: 6, source: "database", createdAt: Date.now() },
    ]);
    expect(totals.kcal).toBe(510);
    expect(totals.protein).toBe(51);
  });
});

describe("plan engine", () => {
  it("builds the requested number of legal training days", () => {
    const subject = profile();
    const plan = buildPlan(subject, EXERCISES, { weeks: 6 });
    expect(plan.days.length).toBe(subject.daysPerWeek);
    expect(plan.source).toBe("engine");
    for (const day of plan.days) {
      expect(day.exercises.length).toBeGreaterThanOrEqual(3);
      const ids = new Set(day.exercises.map((exercise) => exercise.exerciseId));
      expect(ids.size).toBe(day.exercises.length);
      for (const item of day.exercises) {
        const exercise = EXERCISES.find((candidate) => candidate.id === item.exerciseId);
        expect(exercise).toBeDefined();
        expect(isExerciseAllowed(exercise!, subject)).toBe(true);
      }
    }
  });

  it("never programs equipment the user does not own", () => {
    const subject = profile({ equipment: ["bodyweight"], experience: "beginner", daysPerWeek: 3 });
    const plan = buildPlan(subject, EXERCISES, { weeks: 4 });
    for (const day of plan.days) {
      for (const item of day.exercises) {
        const exercise = EXERCISES.find((candidate) => candidate.id === item.exerciseId)!;
        expect(["bodyweight", "other"]).toContain(exercise.equipment);
      }
    }
  });

  it("filters movements that load an injured area", () => {
    const injured = profile({ injuries: ["shoulder"] });
    const plan = buildPlan(injured, EXERCISES, { weeks: 4 });
    for (const day of plan.days) {
      for (const item of day.exercises) {
        const exercise = EXERCISES.find((candidate) => candidate.id === item.exerciseId)!;
        expect(exercise.pattern).not.toBe("vertical_push");
      }
    }
  });
});

describe("on-device plan adjustment", () => {
  it("turns a plain-language instruction into engine constraints without mutating the profile", () => {
    const original = profile();
    const tuned = profileFromInstruction(
      original,
      "my left knee is sore, keep sessions under 45 minutes, swap barbell for dumbbell and add a day",
    );
    expect(tuned.injuries).toContain("knee");
    expect(tuned.sessionMinutes).toBe(45);
    expect(tuned.equipment).not.toContain("barbell");
    expect(tuned.equipment).toContain("dumbbell");
    expect(tuned.daysPerWeek).toBe(5);
    expect(original.injuries).toEqual([]);
    expect(original.equipment).toContain("barbell");
    expect(original.daysPerWeek).toBe(4);
  });

  it("rebuilds the block while preserving its identity", () => {
    const original = buildPlan(profile(), EXERCISES, { weeks: 6, name: "Test block" });
    const adjusted = adjustPlanLocally(original, profile(), "make sessions shorter and avoid shoulder work");
    expect(adjusted.id).toBe(original.id);
    expect(adjusted.createdAt).toBe(original.createdAt);
    expect(adjusted.weeks).toBe(original.weeks);
    expect(adjusted.days).toHaveLength(original.days.length);
    expect(adjusted.rationale).toContain("Adjusted on the phone");
    expect(adjusted.source).toBe("engine");
    expect(adjusted.days.every((day) => day.exercises.length >= 3)).toBe(true);
  });
});
