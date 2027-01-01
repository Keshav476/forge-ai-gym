import type { Plan, Profile } from "@shared/domain";

import { EXERCISES } from "@/lib/data/exercises";
import { buildPlan } from "@/lib/domain/plan";

const INJURY_AREAS = ["shoulder", "lower back", "knee", "elbow", "wrist", "hip", "ankle", "neck"];

/**
 * Applies the constraints the engine can actually honor: painful areas, session length,
 * available equipment and training frequency. Pure; the input profile is not mutated.
 */
export const profileFromInstruction = (profile: Profile, instruction: string): Profile => {
  const lower = instruction.toLowerCase();
  const next: Profile = {
    ...profile,
    injuries: [...profile.injuries],
    equipment: [...profile.equipment],
  };

  for (const area of INJURY_AREAS) {
    if (lower.includes(area) && !next.injuries.includes(area)) next.injuries.push(area);
  }

  if (/short|less time|quick|30 ?min|45 ?min|time poor/.test(lower)) {
    next.sessionMinutes = Math.max(30, next.sessionMinutes - 15);
  }
  if (/more volume|add volume|longer|more time/.test(lower)) {
    next.sessionMinutes = Math.min(90, next.sessionMinutes + 15);
  }
  if (/less volume|reduce volume|drop volume|cut volume/.test(lower)) {
    next.sessionMinutes = Math.max(30, next.sessionMinutes - 15);
  }

  if (/(swap|replace|instead).*(barbell|dumbbell)|dumbbell.*(instead|swap|replace)/.test(lower)) {
    next.equipment = next.equipment.filter((item) => item !== "barbell");
    if (!next.equipment.includes("dumbbell")) next.equipment.push("dumbbell");
  }
  if (/bodyweight only|no gym|home only|hotel/.test(lower)) {
    next.equipment = ["bodyweight", "dumbbell"];
  }

  if (/add.*(day|session|frequency)/.test(lower)) {
    next.daysPerWeek = Math.min(6, profile.daysPerWeek + 1);
  }
  if (/fewer days|reduce.*(day|frequency)|less days/.test(lower)) {
    next.daysPerWeek = Math.max(2, profile.daysPerWeek - 1);
  }

  return next;
};

/**
 * Rewrites a block on the phone from a plain-language instruction. Unsupported wishes still
 * trigger a clean rebuild, but nothing is sent to a model.
 */
export const adjustPlanLocally = (plan: Plan, profile: Profile, instruction: string): Plan => {
  const next = profileFromInstruction(profile, instruction);
  const rationale = `${plan.rationale}\n\nAdjusted on the phone: ${instruction.trim()}`;
  const rebuilt = buildPlan(next, EXERCISES, {
    weeks: plan.weeks,
    name: plan.name,
    rationale,
  });

  return {
    ...rebuilt,
    id: plan.id,
    createdAt: plan.createdAt,
    active: plan.active,
    startedAt: plan.startedAt,
    source: "engine",
  };
};
