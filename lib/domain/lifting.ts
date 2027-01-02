import type { SetEntry, SetType } from "@shared/domain";

export const SET_TYPE_LABEL: Record<SetType, string> = {
  warmup: "Warm-up",
  working: "Working",
  failure: "Failure",
  drop: "Drop",
};

export const SET_TYPE_SHORT: Record<SetType, string> = {
  warmup: "WARM",
  working: "WORK",
  failure: "FAIL",
  drop: "DROP",
};

export const setType = (set: Pick<SetEntry, "type">): SetType => set.type ?? "working";

export const isWorkingSet = (set: Pick<SetEntry, "type">): boolean => setType(set) !== "warmup";

export const rirFromRpe = (rpe: number | null): number | null =>
  rpe == null ? null : Math.max(0, Math.round((10 - rpe) * 2) / 2);

export const percentageTable = (oneRepMax: number): Array<{ pct: number; load: number; reps: string }> => {
  const rows = [
    { pct: 100, reps: "1" },
    { pct: 95, reps: "2" },
    { pct: 90, reps: "3-4" },
    { pct: 85, reps: "5-6" },
    { pct: 80, reps: "7-8" },
    { pct: 75, reps: "9-10" },
    { pct: 70, reps: "11-12" },
    { pct: 65, reps: "13-15" },
  ];
  return rows.map((row) => ({
    ...row,
    load: Math.round(((oneRepMax * row.pct) / 100) * 2) / 2,
  }));
};

export interface WarmupSet {
  pct: number;
  load: number;
  reps: number;
  label: string;
}

/**
 * A simple ramp that leaves the working weight untouched. The exact numbers are a starting
 * point; the lifter can edit every set.
 */
export const warmupSets = (workingWeight: number, barWeight = 20): WarmupSet[] => {
  if (!Number.isFinite(workingWeight) || workingWeight <= barWeight) return [];
  const steps = [
    { pct: 40, reps: 8, label: "Ramp" },
    { pct: 55, reps: 5, label: "Ramp" },
    { pct: 70, reps: 3, label: "Ramp" },
    { pct: 85, reps: 1, label: "Primer" },
  ];
  const values: WarmupSet[] = [{ pct: 0, load: barWeight, reps: 10, label: "Empty bar" }];
  for (const step of steps) {
    const load = Math.max(barWeight, Math.round(((workingWeight * step.pct) / 100) / 2.5) * 2.5);
    if (values.some((item) => item.load === load)) continue;
    values.push({ ...step, load });
  }
  return values;
};

export interface PlateResult {
  perSide: number[];
  leftover: number;
  achievable: number;
}

/**
 * Greedy plate loading for one side of a barbell. It is exact for standard plate sets and
 * reports any remainder instead of silently pretending the weight is available.
 */
export const plateBreakdown = (
  target: number,
  barWeight: number,
  plates: number[],
): PlateResult => {
  const perSideTarget = Math.max(0, (target - barWeight) / 2);
  const sorted = [...plates].sort((a, b) => b - a);
  const perSide: number[] = [];
  let remaining = perSideTarget;
  for (const plate of sorted) {
    while (remaining + 0.001 >= plate) {
      perSide.push(plate);
      remaining -= plate;
    }
  }
  return {
    perSide,
    leftover: Math.round(remaining * 100) / 100,
    achievable: Math.round((barWeight + perSide.reduce((sum, plate) => sum + plate, 0) * 2) * 100) / 100,
  };
};

export const KG_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
export const LB_PLATES = [45, 35, 25, 10, 5, 2.5];

export const plateLabel = (plates: number[]): string =>
  plates.length === 0 ? "Empty bar" : plates.map((plate) => `${plate}`).join(" + ");
