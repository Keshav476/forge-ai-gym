import type { AiMealItem, FoodItem } from "@shared/domain";

import { FOODS } from "@/lib/data/foods";
import { scaleMacros } from "@/lib/domain/nutrition";

/**
 * Offline meal description parser. It never calls a server: the text is matched against the
 * bundled food table and portions are estimated from the quantity and the food's serving size.
 * It is deliberately forgiving — "2 rotis and dal" should produce two editable rows.
 */

const NUMBER_WORDS: Record<string, number> = {
  half: 0.5,
  quarter: 0.25,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

const UNIT_PATTERN =
  "kilograms?|kg|grams?|gm|millilit(?:er|re)s?|ml|lit(?:er|re)s?|cups?|glass(?:es)?|bowls?|plates?|pieces?|pcs?|slices?|scoops?|tablespoons?|tbsp|teaspoons?|tsp|cans?|bottles?|handfuls?|servings?|l|g";

const QUANTITY_PATTERN = `\\d+(?:\\.\\d+)?|half|quarter|${Object.keys(NUMBER_WORDS)
  .filter((word) => !["half", "quarter"].includes(word))
  .join("|")}`;

const UNIT_GRAMS: Record<string, number | null> = {
  kg: 1000,
  kilogram: 1000,
  kilograms: 1000,
  g: 1,
  gm: 1,
  gram: 1,
  grams: 1,
  ml: 1,
  millilitre: 1,
  millilitres: 1,
  milliliter: 1,
  milliliters: 1,
  l: 1000,
  litre: 1000,
  litres: 1000,
  liter: 1000,
  liters: 1000,
  cup: 200,
  cups: 200,
  glass: 250,
  glasses: 250,
  bowl: 300,
  bowls: 300,
  plate: null,
  plates: null,
  piece: null,
  pieces: null,
  pcs: null,
  slice: null,
  slices: null,
  scoop: 100,
  scoops: 100,
  tbsp: 15,
  tablespoon: 15,
  tablespoons: 15,
  tsp: 5,
  teaspoon: 5,
  teaspoons: 5,
  can: 330,
  cans: 330,
  bottle: 330,
  bottles: 330,
  handful: 30,
  handfuls: 30,
  serving: null,
  servings: null,
};

/** Ambiguous single words that should resolve to one canonical row. */
const ALIASES: Record<string, string> = {
  chapati: "Roti (chapati)",
  chapatis: "Roti (chapati)",
  phulka: "Roti (chapati)",
  roti: "Roti (chapati)",
  rotis: "Roti (chapati)",
  dal: "Lentils, cooked (dal)",
  daal: "Lentils, cooked (dal)",
  dhal: "Lentils, cooked (dal)",
  lentil: "Lentils, cooked (dal)",
  lentils: "Lentils, cooked (dal)",
  chole: "Chickpeas, cooked (chole)",
  chana: "Chickpeas, cooked (chole)",
  chickpea: "Chickpeas, cooked (chole)",
  chickpeas: "Chickpeas, cooked (chole)",
  rajma: "Kidney beans, cooked (rajma)",
  curd: "Curd (dahi)",
  dahi: "Curd (dahi)",
  yogurt: "Greek yogurt, plain 2%",
  yoghurt: "Greek yogurt, plain 2%",
  rice: "Rice, white cooked",
  chicken: "Chicken breast, cooked",
  egg: "Whole egg",
  eggs: "Whole egg",
  milk: "Milk, whole",
  bread: "Bread, whole wheat",
  toast: "Bread, whole wheat",
  potato: "Potato, boiled",
  potatoes: "Potato, boiled",
  salmon: "Salmon, cooked",
  beef: "Beef steak, cooked",
  steak: "Beef steak, cooked",
  oats: "Oats, dry",
  oatmeal: "Oatmeal with milk",
  porridge: "Oatmeal with milk",
  banana: "Banana",
  apple: "Apple",
  coffee: "Coffee, black",
  tea: "Tea with milk",
  chai: "Tea with milk",
  coke: "Coca-Cola",
  cola: "Coca-Cola",
  soda: "Coca-Cola",
  fries: "French fries",
  chips: "French fries",
  whey: "Whey protein powder",
  "protein shake": "Protein shake with milk",
  shake: "Protein shake with milk",
  biryani: "Chicken biryani",
  samosa: "Samosa",
  idli: "Idli",
  dosa: "Dosa",
  poha: "Poha",
  upma: "Upma",
  khichdi: "Khichdi",
  paneer: "Paneer",
  tofu: "Tofu, firm",
  quinoa: "Quinoa, cooked",
  pasta: "Pasta, cooked",
  naan: "Naan",
  muesli: "Muesli",
  granola: "Granola",
  cornflakes: "Cornflakes",
  almonds: "Almonds",
  walnuts: "Walnuts",
  cashews: "Cashews",
  hummus: "Hummus",
  guacamole: "Guacamole",
};

const STOP_WORDS = new Set(["and", "with", "of", "a", "an", "the", "some", "my", "for", "plus"]);

const stem = (word: string): string => {
  const clean = word.replace(/[^a-z0-9]/g, "");
  if (clean.length > 3 && clean.endsWith("s") && !clean.endsWith("ss")) return clean.slice(0, -1);
  return clean;
};

const tokens = (text: string): string[] =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 0 && !STOP_WORDS.has(word))
    .map(stem);

const canonicalFood = (name: string): FoodItem | null => FOODS.find((food) => food.name === name) ?? null;

const resolveFood = (raw: string): FoodItem | null => {
  const cleaned = raw
    .toLowerCase()
    .replace(/\b(fresh|grilled|fried|boiled|steamed|cooked|raw|plain|homemade|large|small|medium|extra)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return null;

  const alias = ALIASES[cleaned];
  if (alias) return canonicalFood(alias);

  const segmentTokens = tokens(cleaned);
  if (segmentTokens.length === 0) return null;
  const segmentSet = new Set(segmentTokens);

  let best: { food: FoodItem; score: number } | null = null;
  for (const food of FOODS) {
    const foodName = food.name.toLowerCase();
    const foodTokens = tokens(foodName);
    if (foodTokens.length === 0) continue;

    let overlap = 0;
    for (const token of new Set(foodTokens)) {
      if (segmentSet.has(token)) overlap += 1;
    }
    if (overlap === 0) continue;

    let score = overlap * 2;
    if (foodName === cleaned) score += 8;
    if (cleaned.includes(foodName)) score += 5;
    if (foodName.includes(cleaned) && cleaned.length >= 4) score += 2;
    if (overlap === foodTokens.length) score += 1.5;
    if (segmentTokens.length === 1 && food.category === "Protein") score += 0.4;
    if (segmentTokens.length === 1 && food.category === "Carbs") score += 0.4;
    // Prefer the shorter, more canonical name when two rows describe the same thing.
    score -= foodName.length * 0.004;

    if (!best || score > best.score) best = { food, score };
  }

  return best && best.score >= 2 ? best.food : null;
};

const toNumber = (value: string): number => {
  const normalized = value.toLowerCase();
  if (normalized in NUMBER_WORDS) return NUMBER_WORDS[normalized];
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 1;
};

interface ParsedSegment {
  quantity: number;
  unit: string | null;
  foodText: string;
}

const parseQuantity = (segment: string): ParsedSegment => {
  const prepared = segment
    .replace(/\b(a|an)\s+(glass|cup|bowl|plate|slice|piece|can|bottle|scoop|serving)\s+of\b/g, "1 $2")
    .replace(/\b(a|an)\s+/g, "1 ")
    .trim();

  const leading = prepared.match(new RegExp(`^(${QUANTITY_PATTERN})\\s*(.*)$`, "i"));
  if (leading) {
    const rest = leading[2]?.trim() ?? "";
    const unitMatch = rest.match(new RegExp(`^(${UNIT_PATTERN})\\b\\s*(?:of\\s+)?(.*)$`, "i"));
    return {
      quantity: toNumber(leading[1]),
      unit: unitMatch?.[1]?.toLowerCase() ?? null,
      foodText: (unitMatch?.[2] ?? rest).trim(),
    };
  }

  const trailing = prepared.match(
    new RegExp(`^(.+?)\\s+(${QUANTITY_PATTERN})\\s*(${UNIT_PATTERN})?$`, "i"),
  );
  if (trailing) {
    return {
      quantity: toNumber(trailing[2]),
      unit: trailing[3]?.toLowerCase() ?? null,
      foodText: trailing[1]?.trim() ?? "",
    };
  }

  return { quantity: 1, unit: null, foodText: prepared };
};

const gramsFor = (food: FoodItem, quantity: number, unit: string | null): number => {
  const count = Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
  if (unit && unit in UNIT_GRAMS) {
    const unitGrams = UNIT_GRAMS[unit];
    if (unitGrams !== null) return count * unitGrams;
    return count * food.servingGrams;
  }
  return count * food.servingGrams;
};

export interface ParsedMealText {
  items: AiMealItem[];
  unmatched: string[];
}

export const parseMealText = (text: string): ParsedMealText => {
  const segments = text
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\bwith\b/g, " and ")
    .replace(/[\n;]/g, ",")
    .split(/,|\band\b|\bplus\b|\+/)
    .map((segment) => segment.trim())
    .filter((segment) => segment.length > 1);

  const items: AiMealItem[] = [];
  const unmatched: string[] = [];
  const seen = new Map<string, number>();

  for (const segment of segments) {
    const parsed = parseQuantity(segment);
    if (!parsed.foodText) continue;
    const food = resolveFood(parsed.foodText);
    if (!food) {
      unmatched.push(segment);
      continue;
    }
    const grams = Math.round(Math.min(2000, Math.max(1, gramsFor(food, parsed.quantity, parsed.unit))));
    const macros = scaleMacros(food, grams);
    const existing = seen.get(food.id);
    if (existing !== undefined) {
      const previous = items[existing];
      const totalGrams = previous.grams + grams;
      const combined = scaleMacros(food, totalGrams);
      items[existing] = { ...previous, grams: totalGrams, ...combined };
    } else {
      seen.set(food.id, items.length);
      items.push({
        name: food.name,
        grams,
        kcal: macros.kcal,
        protein: macros.protein,
        carbs: macros.carbs,
        fat: macros.fat,
      });
    }
    if (items.length >= 12) break;
  }

  return { items, unmatched };
};
