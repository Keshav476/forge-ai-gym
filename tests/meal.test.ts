import { describe, expect, it } from "vitest";

import { parseMealText } from "@/lib/domain/meal-text";
import { estimateFromLabels, scaleEstimate, standardPlateEstimate } from "@/lib/vision/food-labels";

const byName = (items: ReturnType<typeof parseMealText>["items"], needle: string) =>
  items.find((item) => item.name.toLowerCase().includes(needle));

describe("offline meal text parser", () => {
  it("parses a mixed Indian meal with counts and a glass", () => {
    const { items, unmatched } = parseMealText("2 eggs, 2 rotis, dal and a glass of milk");
    expect(unmatched).toEqual([]);
    expect(items).toHaveLength(4);
    expect(byName(items, "egg")?.grams).toBe(100);
    expect(byName(items, "roti")?.grams).toBe(80);
    expect(byName(items, "dal")?.grams).toBe(200);
    expect(byName(items, "milk")?.grams).toBe(250);
    expect(items.every((item) => item.kcal > 0)).toBe(true);
  });

  it("honours explicit gram amounts", () => {
    const { items } = parseMealText("200g chicken breast and 150g rice");
    expect(byName(items, "chicken breast")?.grams).toBe(200);
    expect(byName(items, "rice")?.grams).toBe(150);
    expect(byName(items, "chicken breast")?.protein).toBeGreaterThan(50);
  });

  it("scales a half plate from the serving size", () => {
    const { items } = parseMealText("half plate chicken biryani");
    expect(items).toHaveLength(1);
    expect(items[0].name).toBe("Chicken biryani");
    expect(items[0].grams).toBe(125);
  });

  it("reports foods it cannot match", () => {
    const { items, unmatched } = parseMealText("unicorn steak and 100g rice");
    expect(items).toHaveLength(1);
    expect(unmatched[0]).toContain("unicorn");
  });
});

describe("on-device label estimator", () => {
  it("turns specific labels into editable rows", () => {
    const estimate = estimateFromLabels([
      { text: "Cheeseburger", confidence: 0.92 },
      { text: "French fries", confidence: 0.81 },
    ]);
    expect(estimate.generic).toBe(false);
    expect(estimate.items.map((item) => item.name)).toEqual(["Beef burger", "French fries"]);
    expect(estimate.items[0].grams).toBe(200);
    expect(estimate.items[0].kcal).toBeGreaterThan(400);
  });

  it("falls back to a mixed plate for generic food labels", () => {
    const estimate = estimateFromLabels([
      { text: "Food", confidence: 0.8 },
      { text: "Tableware", confidence: 0.7 },
    ]);
    expect(estimate.generic).toBe(true);
    expect(estimate.items).toHaveLength(3);
    expect(estimate.items.reduce((sum, item) => sum + item.kcal, 0)).toBeGreaterThan(400);
  });

  it("scales every row and keeps macros proportional", () => {
    const base = standardPlateEstimate();
    const large = scaleEstimate(base, 1.35);
    expect(large[0].grams).toBeGreaterThan(base[0].grams);
    expect(large[0].kcal).toBeGreaterThan(base[0].kcal);
    const small = scaleEstimate(base, 0.7);
    expect(small[0].kcal).toBeLessThan(base[0].kcal);
  });

  it("returns nothing when no label looks like food", () => {
    const estimate = estimateFromLabels([{ text: "Sunglasses", confidence: 0.9 }]);
    expect(estimate.items).toEqual([]);
    expect(estimate.generic).toBe(false);
  });
});
