import { describe, expect, it } from "vitest";

import type { Profile, SessionLog } from "@shared/domain";

import { EXERCISES } from "@/lib/data/exercises";
import {
  KG_PLATES,
  percentageTable,
  plateBreakdown,
  rirFromRpe,
  warmupSets,
} from "@/lib/domain/lifting";
import { buildPlan } from "@/lib/domain/plan";
import { todayKey } from "@/lib/domain/nutrition";
import { planDayForDate, trainingWeekdays, weekSchedule } from "@/lib/domain/schedule";
import { emptyDailyLog, waterGoalMl, withSupplement } from "@/lib/domain/wellness";
import { sessionSets, sessionVolume } from "@/lib/utils/format";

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

describe("set typing and volume", () => {
  it("excludes warm-ups from volume and working-set counts", () => {
    const log = session([
      {
        exerciseId: "Barbell_Bench_Press_-_Medium_Grip",
        sets: [
          { id: "w1", weightKg: 40, reps: 10, rpe: null, at: Date.now(), bodyweight: false, type: "warmup" },
          { id: "w2", weightKg: 60, reps: 5, rpe: null, at: Date.now(), bodyweight: false, type: "warmup" },
          { id: "s1", weightKg: 80, reps: 8, rpe: 8, at: Date.now(), bodyweight: false, type: "working" },
          { id: "s2", weightKg: 80, reps: 7, rpe: 9, at: Date.now(), bodyweight: false, type: "failure" },
        ],
      },
    ]);
    expect(sessionVolume(log)).toBe(80 * 8 + 80 * 7);
    expect(sessionSets(log)).toBe(2);
  });

  it("treats legacy sets without a type as working", () => {
    const log = session([
      {
        exerciseId: "Barbell_Squat",
        sets: [{ id: "1", weightKg: 100, reps: 5, rpe: 8, at: Date.now(), bodyweight: false }],
      },
    ]);
    expect(sessionSets(log)).toBe(1);
    expect(sessionVolume(log)).toBe(500);
  });

  it("derives RIR from RPE", () => {
    expect(rirFromRpe(10)).toBe(0);
    expect(rirFromRpe(8)).toBe(2);
    expect(rirFromRpe(7.5)).toBe(2.5);
    expect(rirFromRpe(null)).toBeNull();
  });
});

describe("plate and warm-up math", () => {
  it("breaks a load into plates per side", () => {
    const result = plateBreakdown(100, 20, KG_PLATES);
    expect(result.perSide).toEqual([25, 15]);
    expect(result.achievable).toBe(100);
    expect(result.leftover).toBe(0);
  });

  it("reports the remainder instead of pretending a load is achievable", () => {
    const result = plateBreakdown(101, 20, KG_PLATES);
    expect(result.perSide).toEqual([25, 15]);
    expect(result.leftover).toBe(0.5);
    expect(result.achievable).toBe(100);
  });

  it("builds an ascending ramp below the working weight", () => {
    const ramp = warmupSets(100, 20);
    expect(ramp.length).toBeGreaterThanOrEqual(4);
    expect(ramp[0].load).toBe(20);
    expect(ramp[ramp.length - 1].load).toBeLessThan(100);
    expect(ramp.map((set) => set.load)).toEqual([...ramp.map((set) => set.load)].sort((a, b) => a - b));
  });

  it("returns no ramp when the bar is already the working weight", () => {
    expect(warmupSets(20, 20)).toEqual([]);
  });

  it("builds a percentage table from a 1RM", () => {
    const table = percentageTable(100);
    expect(table[0]).toMatchObject({ pct: 100, load: 100, reps: "1" });
    expect(table.find((row) => row.pct === 80)?.load).toBe(80);
  });
});

describe("wellness diary", () => {
  it("creates a zeroed day and scales the water goal to bodyweight", () => {
    const log = emptyDailyLog("2027-01-01");
    expect(log.waterMl).toBe(0);
    expect(log.supplements).toEqual([]);
    expect(waterGoalMl(80)).toBe(2750);
    expect(waterGoalMl(40)).toBe(1500);
  });

  it("toggles supplements without duplicates and syncs creatine", () => {
    const log = emptyDailyLog("2027-01-01");
    const withCreatine = withSupplement(log, "creatine", true);
    expect(withCreatine.supplements).toEqual(["creatine"]);
    expect(withCreatine.creatineG).toBe(5);
    const again = withSupplement(withCreatine, "creatine", true);
    expect(again.supplements).toEqual(["creatine"]);
    const removed = withSupplement(again, "creatine", false);
    expect(removed.supplements).toEqual([]);
    expect(removed.creatineG).toBe(0);
  });
});

describe("weekly schedule", () => {
  it("maps training weekdays for common splits", () => {
    expect(trainingWeekdays(2)).toEqual([1, 4]);
    expect(trainingWeekdays(3)).toEqual([1, 3, 5]);
    expect(trainingWeekdays(4)).toEqual([1, 2, 4, 5]);
    expect(trainingWeekdays(6)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("puts plan days on training dates and leaves rest days empty", () => {
    const plan = buildPlan(profile(), EXERCISES, { weeks: 4 });
    const monday = new Date(2027, 0, 4, 12);
    const tuesday = new Date(2027, 0, 5, 12);
    const wednesday = new Date(2027, 0, 6, 12);
    expect(planDayForDate(plan, monday)?.id).toBe(plan.days[0].id);
    expect(planDayForDate(plan, tuesday)?.id).toBe(plan.days[1].id);
    expect(planDayForDate(plan, wednesday)).toBeNull();
  });

  it("marks a scheduled session complete for that date", () => {
    const plan = buildPlan(profile(), EXERCISES, { weeks: 4 });
    const monday = new Date(2027, 0, 4, 12);
    const day = plan.days[0];
    const done = session([], {
      planId: plan.id,
      dayId: day.id,
      startedAt: monday.getTime() - 60 * 60 * 1000,
      finishedAt: monday.getTime() - 30 * 60 * 1000,
    });
    const week = weekSchedule(plan, [done], monday);
    expect(week[0].status).toBe("done");
    expect(week[0].session?.id).toBe(done.id);
    expect(week[0].dateKey).toBe(todayKey(monday));
    expect(week[2].status).toBe("rest");
  });
});
