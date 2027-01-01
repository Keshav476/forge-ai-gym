import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { getSessionCookieName, getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { invokeLLM } from "./_core/llm";

/**
 * AI routes. The app is local-first; these endpoints exist only so the LLM credential stays on
 * the server. Every route degrades to an explicit error the client can recover from with the
 * deterministic engines.
 */

const MODEL_CHAIN = ["gpt-6-luna", "gpt-5-mini", "gemini-3.8-flash"];

const callWithFallback = async (params: Parameters<typeof invokeLLM>[0]) => {
  let lastError: unknown;
  for (const model of MODEL_CHAIN) {
    try {
      return await invokeLLM({ ...params, model });
    } catch (error) {
      lastError = error;
      console.warn(`[ai] model ${model} failed`);
    }
  }
  throw lastError instanceof Error ? lastError : new Error("All models failed");
};

const withTimeout = async <T,>(promise: Promise<T>, ms: number): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("AI request timed out")), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
};

const messageText = (result: Awaited<ReturnType<typeof invokeLLM>>): string => {
  const content = result.choices[0]?.message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((part) => (part.type === "text" ? part.text : "")).join("");
  }
  return "";
};

const parseJson = <T,>(text: string): T => {
  const trimmed = text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/, "");
  return JSON.parse(trimmed) as T;
};

const profileSchema = z.object({
  name: z.string().max(60).default("Athlete"),
  sex: z.enum(["male", "female"]),
  age: z.number().min(13).max(95),
  heightCm: z.number().min(120).max(230),
  weightKg: z.number().min(35).max(250),
  goal: z.enum(["build_muscle", "lose_fat", "get_stronger", "recomp", "general_health"]),
  experience: z.enum(["beginner", "intermediate", "advanced"]),
  daysPerWeek: z.number().min(2).max(6),
  sessionMinutes: z.number().min(20).max(120),
  equipment: z.array(z.string()).min(1),
  activity: z.enum(["sedentary", "light", "moderate", "very", "extra"]),
  injuries: z.array(z.string()).default([]),
  unitSystem: z.enum(["metric", "imperial"]).default("metric"),
  createdAt: z.number().default(0),
  updatedAt: z.number().default(0),
});

const catalogItemSchema = z.object({
  id: z.string(),
  n: z.string(),
  p: z.string(),
  eq: z.string(),
  lv: z.string(),
  m: z.string(),
});

const aiPlanSchema = {
  type: "object",
  properties: {
    name: { type: "string" },
    rationale: { type: "string" },
    days: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          focus: { type: "string" },
          rationale: { type: "string" },
          exercises: {
            type: "array",
            items: {
              type: "object",
              properties: {
                exerciseId: { type: "string" },
                sets: { type: "integer" },
                reps: { type: "string" },
                rpe: { type: "number" },
                restSec: { type: "integer" },
                note: { type: "string" },
              },
              required: ["exerciseId", "sets", "reps", "rpe", "restSec", "note"],
              additionalProperties: false,
            },
          },
        },
        required: ["label", "focus", "rationale", "exercises"],
        additionalProperties: false,
      },
    },
  },
  required: ["name", "rationale", "days"],
  additionalProperties: false,
};

const mealSchema = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          grams: { type: "number" },
          kcal: { type: "number" },
          protein: { type: "number" },
          carbs: { type: "number" },
          fat: { type: "number" },
        },
        required: ["name", "grams", "kcal", "protein", "carbs", "fat"],
        additionalProperties: false,
      },
    },
  },
  required: ["items"],
  additionalProperties: false,
};

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(getSessionCookieName(ctx.req), { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  ai: router({
    generatePlan: publicProcedure
      .input(
        z.object({
          profile: profileSchema,
          weeks: z.number().min(4).max(12).default(6),
          notes: z.string().max(400).default(""),
          catalog: z.array(catalogItemSchema).min(10),
          fatigue: z.record(z.string(), z.number()).default({}),
        }),
      )
      .mutation(async ({ input }) => {
        const { profile, weeks, notes, catalog, fatigue } = input;
        const system =
          "You are Forge's strength coach engine. Build evidence-based resistance training plans. " +
          "Use ONLY exercise ids from the provided catalog. Respect injuries, equipment, experience and days per week. " +
          "Order compound lifts first, 4-6 exercises per day, 2-4 sets, RPE 6-9, rest 60-180s. " +
          "Write concise rationale text in the voice of a precise coach: no hype, no exclamation marks.";

        const user = JSON.stringify({
          athlete: {
            sex: profile.sex,
            age: profile.age,
            heightCm: profile.heightCm,
            weightKg: profile.weightKg,
            goal: profile.goal,
            experience: profile.experience,
            daysPerWeek: profile.daysPerWeek,
            sessionMinutes: profile.sessionMinutes,
            equipment: profile.equipment,
            injuries: profile.injuries,
          },
          weeks,
          notes,
          fatigueByMuscle: fatigue,
          catalog,
        });

        try {
          const result = await withTimeout(
            callWithFallback({
              messages: [
                { role: "system", content: system },
                {
                  role: "user",
                  content:
                    `Build a ${weeks}-week plan. Return JSON with name, rationale and days[]. ` +
                    `Every exerciseId must exist in catalog. Athlete data: ${user}`,
                },
              ],
              response_format: {
                type: "json_schema",
                json_schema: { name: "forge_plan", strict: true, schema: aiPlanSchema },
              },
              maxTokens: 3600,
              reasoning: { effort: "low" },
            }),
            45000,
          );
          const parsed = parseJson<{ name: string; rationale: string; days: unknown[] }>(messageText(result));
          return { ok: true as const, plan: parsed, error: null };
        } catch (error) {
          console.warn("[ai] generatePlan failed", error instanceof Error ? error.message : error);
          return { ok: false as const, plan: null, error: "AI planner unavailable" };
        }
      }),

    parseMeal: publicProcedure
      .input(
        z.object({
          text: z.string().min(2).max(600),
          vocabulary: z.array(z.string()).max(120).default([]),
        }),
      )
      .mutation(async ({ input }) => {
        const system =
          "You convert a meal description into structured nutrition items. Estimate realistic portion sizes in grams. " +
          "Use cooked weights. If a food is unknown, estimate from similar foods. Never return zero calories for food.";
        try {
          const result = await withTimeout(
            callWithFallback({
              messages: [
                { role: "system", content: system },
                {
                  role: "user",
                  content:
                    `Meal: ${input.text}\nKnown foods for reference: ${input.vocabulary
                      .slice(0, 90)
                      .join(", ")}\nReturn JSON items[] with name, grams, kcal, protein, carbs, fat.`,
                },
              ],
              response_format: {
                type: "json_schema",
                json_schema: { name: "meal_items", strict: true, schema: mealSchema },
              },
              maxTokens: 900,
              reasoning: { effort: "low" },
            }),
            30000,
          );
          const parsed = parseJson<{ items: unknown[] }>(messageText(result));
          return { ok: true as const, items: parsed.items, error: null };
        } catch (error) {
          console.warn("[ai] parseMeal failed", error instanceof Error ? error.message : error);
          return { ok: false as const, items: null, error: "AI meal parser unavailable" };
        }
      }),

    adjustPlan: publicProcedure
      .input(
        z.object({
          instruction: z.string().min(3).max(300),
          profile: profileSchema,
          plan: z.object({ name: z.string(), days: z.array(z.any()) }),
          catalog: z.array(catalogItemSchema).min(10),
        }),
      )
      .mutation(async ({ input }) => {
        try {
          const result = await withTimeout(
            callWithFallback({
              messages: [
                {
                  role: "system",
                  content:
                    "You edit an existing training plan. Keep unchanged days identical. Use only catalog exercise ids. " +
                    "Return the complete plan JSON in the same shape.",
                },
                {
                  role: "user",
                  content: JSON.stringify({
                    instruction: input.instruction,
                    plan: input.plan,
                    catalog: input.catalog,
                  }),
                },
              ],
              response_format: {
                type: "json_schema",
                json_schema: { name: "forge_plan", strict: true, schema: aiPlanSchema },
              },
              maxTokens: 3600,
              reasoning: { effort: "low" },
            }),
            45000,
          );
          const parsed = parseJson<{ name: string; rationale: string; days: unknown[] }>(messageText(result));
          return { ok: true as const, plan: parsed, error: null };
        } catch {
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Plan adjustment failed" });
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
