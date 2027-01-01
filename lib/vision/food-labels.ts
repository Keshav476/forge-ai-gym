import type { AiMealItem } from "@shared/domain";

import { FOOD_INDEX } from "@/lib/data/foods";
import { scaleMacros } from "@/lib/domain/nutrition";

/** A label returned by the on-device ML Kit image labeler. */
export interface VisionLabel {
  text: string;
  confidence: number;
  index?: number;
}

export interface LabelEstimate {
  items: AiMealItem[];
  matched: string[];
  generic: boolean;
  labels: VisionLabel[];
}

interface Rule {
  pattern: RegExp;
  foodId: string;
  grams: number;
  tag: string;
  generic?: boolean;
}

/**
 * Ordered from specific dishes to generic categories. The first rule that matches a label wins,
 * which keeps "cheeseburger" from also being counted as generic "fast food".
 */
const RULES: Rule[] = [
  { pattern: /cheeseburger|hamburger|\bburger\b/, foodId: "food-beef-burger", grams: 200, tag: "burger" },
  { pattern: /hot dog/, foodId: "food-hot-dog", grams: 120, tag: "hot dog" },
  { pattern: /pizza/, foodId: "food-pizza-cheese", grams: 180, tag: "pizza" },
  { pattern: /french fries|\bfries\b/, foodId: "food-french-fries", grams: 100, tag: "fries" },
  { pattern: /sushi|sashimi|\bmaki\b/, foodId: "food-sushi-roll", grams: 200, tag: "sushi" },
  { pattern: /shawarma|kebab|kabob/, foodId: "food-chicken-shawarma", grams: 250, tag: "shawarma" },
  { pattern: /taco|nacho|burrito|quesadilla/, foodId: "food-tacos", grams: 120, tag: "tacos" },
  { pattern: /sandwich|\bsub\b|panini/, foodId: "food-sandwich", grams: 180, tag: "sandwich" },
  { pattern: /dumpling|gyoza|momo/, foodId: "food-dumplings", grams: 180, tag: "dumplings" },
  { pattern: /ramen|noodle|pho|chow mein/, foodId: "food-noodles", grams: 250, tag: "noodles" },
  { pattern: /pasta|spaghetti|lasagna|macaroni/, foodId: "food-pasta-cooked", grams: 200, tag: "pasta" },
  { pattern: /biryani|biriyani|pilaf|pilau/, foodId: "food-chicken-biryani", grams: 250, tag: "biryani" },
  { pattern: /fried rice/, foodId: "food-fried-rice", grams: 300, tag: "fried rice" },
  { pattern: /sushi rice|rice|risotto|paella/, foodId: "food-rice-white-cooked", grams: 180, tag: "rice" },
  { pattern: /paneer/, foodId: "food-paneer-butter-masala", grams: 250, tag: "paneer" },
  { pattern: /chicken|turkey|poultry/, foodId: "food-chicken-curry", grams: 250, tag: "chicken" },
  { pattern: /fish|salmon|seafood|shrimp|prawn/, foodId: "food-fish-curry", grams: 250, tag: "fish" },
  { pattern: /mutton|lamb|goat/, foodId: "food-mutton-curry", grams: 250, tag: "mutton" },
  { pattern: /rajma|kidney bean/, foodId: "food-rajma-curry", grams: 250, tag: "rajma" },
  { pattern: /chole|chana|chickpea/, foodId: "food-chana-masala", grams: 250, tag: "chana" },
  { pattern: /dal|daal|lentil|curry|masala|stew/, foodId: "food-dal-makhani", grams: 200, tag: "dal" },
  { pattern: /steak|beef|pork|meat/, foodId: "food-beef-steak-cooked", grams: 150, tag: "steak" },
  { pattern: /egg|omelette|omelet|frittata/, foodId: "food-omelette", grams: 120, tag: "eggs" },
  { pattern: /naan/, foodId: "food-naan", grams: 90, tag: "naan" },
  { pattern: /roti|chapati|phulka/, foodId: "food-roti-chapati", grams: 80, tag: "roti" },
  { pattern: /bread|toast|baguette|bakery|bun/, foodId: "food-bread-whole-wheat", grams: 60, tag: "bread" },
  { pattern: /potato|fries/, foodId: "food-potato-boiled", grams: 200, tag: "potato" },
  { pattern: /salad|greens|lettuce/, foodId: "food-green-salad", grams: 200, tag: "salad" },
  { pattern: /vegetable|veggie|broccoli|spinach|cauliflower/, foodId: "food-vegetable-curry", grams: 200, tag: "vegetables" },
  { pattern: /fruit|banana|apple|orange|mango|berries|grape/, foodId: "food-banana", grams: 120, tag: "fruit" },
  { pattern: /yogurt|yoghurt|curd|dahi/, foodId: "food-greek-yogurt-plain-2", grams: 170, tag: "yogurt" },
  { pattern: /cheese/, foodId: "food-cheese-cheddar", grams: 30, tag: "cheese" },
  { pattern: /cookie|biscuit/, foodId: "food-cookie", grams: 30, tag: "cookie" },
  { pattern: /cake|pie|pastry|brownie|dessert|sweet/, foodId: "food-chocolate-cake", grams: 90, tag: "cake" },
  { pattern: /ice cream|gelato|frozen yogurt/, foodId: "food-ice-cream", grams: 100, tag: "ice cream" },
  { pattern: /cappuccino|latte|coffee|espresso/, foodId: "food-cappuccino", grams: 240, tag: "coffee" },
  { pattern: /tea|chai/, foodId: "food-tea-with-milk", grams: 240, tag: "tea" },
  { pattern: /juice|smoothie/, foodId: "food-orange-juice", grams: 250, tag: "juice" },
  { pattern: /cola|soda|soft drink|coke|pepsi/, foodId: "food-coca-cola", grams: 330, tag: "cola" },
  { pattern: /beer|lager/, foodId: "food-beer", grams: 330, tag: "beer" },
  { pattern: /wine|alcohol|cocktail|whisk|vodka/, foodId: "food-red-wine", grams: 150, tag: "wine" },
  { pattern: /oatmeal|porridge|oats|cereal|granola|muesli/, foodId: "food-oatmeal-with-milk", grams: 300, tag: "oats" },
  { pattern: /soup|broth/, foodId: "food-soup", grams: 300, tag: "soup" },
  { pattern: /samosa/, foodId: "food-samosa", grams: 60, tag: "samosa" },
  { pattern: /dosa/, foodId: "food-masala-dosa", grams: 150, tag: "dosa" },
  { pattern: /idli/, foodId: "food-idli", grams: 100, tag: "idli" },
  { pattern: /poha/, foodId: "food-poha", grams: 180, tag: "poha" },
  { pattern: /upma/, foodId: "food-upma", grams: 180, tag: "upma" },
  { pattern: /khichdi/, foodId: "food-khichdi", grams: 300, tag: "khichdi" },
  { pattern: /chocolate/, foodId: "food-dark-chocolate-70", grams: 25, tag: "chocolate" },
  { pattern: /nuts|almond|cashew|walnut|peanut/, foodId: "food-almonds", grams: 28, tag: "nuts" },
  { pattern: /hummus/, foodId: "food-hummus", grams: 50, tag: "hummus" },
  { pattern: /guacamole|avocado/, foodId: "food-guacamole", grams: 50, tag: "guacamole" },
  { pattern: /pancake|waffle/, foodId: "food-pancakes", grams: 150, tag: "pancakes" },
  { pattern: /french toast/, foodId: "food-french-toast", grams: 150, tag: "french toast" },
  { pattern: /lassi/, foodId: "food-lassi", grams: 250, tag: "lassi" },
  { pattern: /\bmeal\b|\bfood\b|cuisine|lunch|supper|bento|dish|plate|tableware|cutlery|cookware|steaming/, foodId: "", grams: 0, tag: "mixed plate", generic: true },
];

const toItem = (foodId: string, grams: number): AiMealItem | null => {
  const food = FOOD_INDEX[foodId];
  if (!food) return null;
  const macros = scaleMacros(food, grams);
  return {
    name: food.name,
    grams,
    kcal: macros.kcal,
    protein: macros.protein,
    carbs: macros.carbs,
    fat: macros.fat,
  };
};

const mixedPlate = (): AiMealItem[] =>
  [
    toItem("food-rice-white-cooked", 200),
    toItem("food-lentils-cooked-dal", 200),
    toItem("food-vegetable-curry", 150),
  ].filter((item): item is AiMealItem => item !== null);

export const standardPlateEstimate = (): AiMealItem[] => mixedPlate();

export const estimateFromLabels = (labels: VisionLabel[]): LabelEstimate => {
  const sorted = [...labels].sort((a, b) => b.confidence - a.confidence).slice(0, 12);
  const items: AiMealItem[] = [];
  const matched: string[] = [];
  const seen = new Set<string>();
  let generic = false;

  for (const label of sorted) {
    const text = label.text.toLowerCase();
    const rule = RULES.find((candidate) => candidate.pattern.test(text));
    if (!rule) continue;
    if (rule.generic) {
      generic = true;
      continue;
    }
    if (seen.has(rule.foodId)) continue;
    const item = toItem(rule.foodId, rule.grams);
    if (!item) continue;
    seen.add(rule.foodId);
    matched.push(rule.tag);
    items.push(item);
    if (items.length >= 4) break;
  }

  if (items.length === 0 && generic) {
    return { items: mixedPlate(), matched: ["mixed plate"], generic: true, labels: sorted };
  }

  return { items, matched, generic, labels: sorted };
};

/** Scale every row when the athlete picks a smaller or larger portion. */
export const scaleEstimate = (items: AiMealItem[], factor: number): AiMealItem[] => {
  const safe = Math.min(2, Math.max(0.4, factor));
  return items.map((item) => {
    const grams = Math.max(1, Math.round(item.grams * safe));
    const ratio = item.grams > 0 ? grams / item.grams : 1;
    return {
      name: item.name,
      grams,
      kcal: Math.round(item.kcal * ratio),
      protein: Math.round(item.protein * ratio * 10) / 10,
      carbs: Math.round(item.carbs * ratio * 10) / 10,
      fat: Math.round(item.fat * ratio * 10) / 10,
    };
  });
};
