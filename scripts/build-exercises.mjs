/**
 * Builds lib/data/exercises.json from the open free-exercise-db dataset (Unlicense).
 * Source: https://github.com/yuhonas/free-exercise-db
 *
 * Run: node scripts/build-exercises.mjs /path/to/exercises.json
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const SRC = process.argv[2] ?? "/tmp/ex.json";
const OUT = resolve(process.cwd(), "lib/data/exercises.json");

const MUSCLE_TO_SLUG = {
  chest: "chest",
  shoulders: "deltoids",
  abdominals: "abs",
  obliques: "obliques",
  biceps: "biceps",
  triceps: "triceps",
  lats: "upper-back",
  "middle back": "upper-back",
  "lower back": "lower-back",
  traps: "trapezius",
  neck: "neck",
  forearms: "forearm",
  glutes: "gluteal",
  quadriceps: "quadriceps",
  hamstrings: "hamstring",
  calves: "calves",
  adductors: "adductors",
  abductors: "gluteal",
};

const EQUIPMENT = {
  "body only": "bodyweight",
  barbell: "barbell",
  dumbbell: "dumbbell",
  cable: "cable",
  machine: "machine",
  kettlebells: "kettlebell",
  bands: "bands",
  "e-z curl bar": "barbell",
  "medicine ball": "other",
  "exercise ball": "other",
  "foam roll": "other",
  other: "other",
};

// Exercises with a defensible strength standard, keyed by dataset id.
const RANKABLE = {
  Barbell_Squat: "squat",
  Front_Barbell_Squat: "front_squat",
  Barbell_Deadlift: "deadlift",
  Romanian_Deadlift: "romanian_deadlift",
  "Barbell_Bench_Press_-_Medium_Grip": "bench",
  "Barbell_Incline_Bench_Press_-_Medium_Grip": "incline_bench",
  Barbell_Shoulder_Press: "ohp",
  Standing_Military_Press: "ohp",
  Bent_Over_Barbell_Row: "row",
  Pullups: "pullup",
  "Dips_-_Triceps_Version": "dip",
  Pushups: "pushup",
  Barbell_Hip_Thrust: "hip_thrust",
};

const clean = (s) => s.replace(/\s+/g, " ").replace(/\u00be/g, "3/4").trim();

const trimSteps = (steps) => {
  const out = [];
  for (const raw of steps) {
    const step = clean(raw);
    if (!step) continue;
    if (/^repeat for the recommended amount/i.test(step)) continue;
    if (/^now you are ready/i.test(step)) continue;
    out.push(step.length > 480 ? `${step.slice(0, 477)}...` : step);
    if (out.length >= 4) break;
  }
  return out;
};

function classify(name, category, primary) {
  const n = name.toLowerCase();
  const has = (...keys) => keys.some((k) => n.includes(k));

  if (category === "stretching" || has("stretch", "foam roll", "mobility")) return "mobility";
  if (has("jump rope", "running", "run,", "sprint", "walk", "bike", "elliptical", "stairmaster", "rowing, stationary", "ski"))
    return "conditioning";
  if (has("farmer", "carry")) return "carry";
  if (has("calf")) return "calves";
  if (has("plank", "crunch", "sit-up", "situp", "sit up", "leg raise", "leg-raise", "russian twist", "ab wheel", "hanging", "wood chop", "pallof", "dead bug", "hollow"))
    return "core";
  if (has("leg curl", "leg extension", "leg press", "adduction", "abduction", "hip extension", "glute bridge", "hip thrust"))
    return "legs_accessory";
  if (has("lunge", "split squat", "step-up", "step up")) return "lunge";
  if (has("squat")) return "squat";
  if (has("deadlift", "romanian", "good morning", "back extension", "hyperextension", "kettlebell swing", "swing"))
    return "hinge";
  if (has("bench press", "push-up", "pushup", "push up", "chest press", "chest fly", "pec deck", "crossover", "fly", "dip"))
    return "horizontal_push";
  if (has("shoulder press", "overhead press", "military press", "push press", "arnold press", "jerk"))
    return "vertical_push";
  if (has("lateral raise", "front raise", "rear delt", "reverse fly", "face pull", "upright row", "shrug"))
    return "shoulders";
  if (has("pulldown", "pull-down", "pullup", "pull-up", "chin-up", "chinup", "pull up"))
    return "vertical_pull";
  if (has("row", "pullover")) return "horizontal_pull";
  if (has("curl") && !has("leg curl", "wrist curl", "neck")) return "arms_biceps";
  if (has("triceps", "skull", "pushdown", "kickback", "close-grip", "close grip", "extension") && !has("leg extension"))
    return "arms_triceps";
  if (has("wrist", "grip", "forearm")) return "forearms";
  if (has("neck")) return "neck";
  if (has("raise") || has("fly")) return "shoulders";
  if (has("press")) return primary.includes("chest") ? "horizontal_push" : "vertical_push";
  return "other";
}

const data = JSON.parse(readFileSync(SRC, "utf8"));
const seen = new Set();
const exercises = [];

for (const e of data) {
  if (!e || !e.name || !e.id) continue;
  if (seen.has(e.id)) continue;
  seen.add(e.id);

  const primary = (e.primaryMuscles ?? []).filter((m) => MUSCLE_TO_SLUG[m]);
  if (primary.length === 0) continue;

  const secondary = (e.secondaryMuscles ?? []).filter((m) => MUSCLE_TO_SLUG[m] && !primary.includes(m));
  const category = e.category ?? "strength";
  const pattern = classify(e.name, category, primary);

  exercises.push({
    id: e.id,
    name: clean(e.name),
    equipment: EQUIPMENT[e.equipment] ?? "other",
    level: e.level === "expert" ? "advanced" : (e.level ?? "beginner"),
    category,
    mechanic: e.mechanic ?? (primary.length > 1 ? "compound" : "isolation"),
    force: e.force ?? null,
    primary,
    secondary,
    pattern,
    rankLift: RANKABLE[e.id] ?? null,
    image: e.images?.[0] ? `https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/${e.images[0]}` : null,
    steps: trimSteps(e.instructions ?? []),
  });
}

exercises.sort((a, b) => a.name.localeCompare(b.name));
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(exercises));

const counts = {};
for (const e of exercises) counts[e.pattern] = (counts[e.pattern] ?? 0) + 1;
const rankable = exercises.filter((e) => e.rankLift);
console.log("exercises:", exercises.length, "rankable:", rankable.length);
console.log("patterns:", counts);
console.log("rankable ids:", rankable.map((e) => `${e.id}:${e.rankLift}`).join(", "));
console.log("size KB:", Math.round(JSON.stringify(exercises).length / 1024));
