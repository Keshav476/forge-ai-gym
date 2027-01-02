import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";

import type { AiMealItem, FoodItem, FoodLogEntry, MealSlot } from "@shared/domain";

import { AppHeader } from "@/components/app-header";
import { WellnessCard } from "@/components/wellness-card";
import { AppText } from "@/components/ui/text";
import { Button, Card, Chip, Divider } from "@/components/ui/primitives";
import { Field, SegmentedControl } from "@/components/ui/form";
import { Sheet, Stepper } from "@/components/ui/sheet";
import { ProgressRing } from "@/components/ui/ring";
import { Screen, SectionHeader } from "@/components/ui/screen";
import { palette, radius } from "@/lib/design/tokens";
import { searchFoods } from "@/lib/data/foods";
import { dateKeyOffset, macroPct, mealForNow, mealLabels, scaleMacros, todayKey } from "@/lib/domain/nutrition";
import { parseMealText } from "@/lib/domain/meal-text";
import { useAppStore } from "@/lib/store/useAppStore";
import { useDayEntries, useDayTotals, useTargets } from "@/lib/store/selectors";
import { formatShortDate } from "@/lib/utils/format";

export default function NutritionScreen() {
  const router = useRouter();
  const [offset, setOffset] = useState(0);
  const date = offset === 0 ? todayKey() : dateKeyOffset(offset);
  const entries = useDayEntries(date);
  const totals = useDayTotals(date);
  const targets = useTargets();
  const profile = useAppStore((state) => state.profile);
  const addFood = useAppStore((state) => state.addFood);
  const removeFood = useAppStore((state) => state.removeFood);
  const allFoods = useAppStore((state) => state.foods);

  const [addFor, setAddFor] = useState<MealSlot | null>(null);
  const [expanded, setExpanded] = useState(false);

  const dateLabel = useMemo(() => {
    if (offset === 0) return "Today";
    if (offset === 1) return "Yesterday";
    const d = new Date();
    d.setDate(d.getDate() - offset);
    return formatShortDate(d);
  }, [offset]);

  const history = useMemo(() => {
    const values: number[] = [];
    const labels: string[] = [];
    for (let i = 13; i >= 0; i--) {
      const key = dateKeyOffset(i);
      const total = allFoods.filter((entry) => entry.date === key).reduce((sum, entry) => sum + entry.kcal, 0);
      values.push(total);
      const d = new Date();
      d.setDate(d.getDate() - i);
      labels.push(`${d.getDate()}`);
    }
    return { values, labels };
  }, [allFoods]);

  const kcalLeft = targets ? Math.round(targets.kcal - totals.kcal) : 0;

  return (
    <Screen glow>
      <AppHeader title="Fuel" eyebrow={dateLabel} showRank={false} />

      <Card style={{ gap: 16 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 18 }}>
          <ProgressRing progress={targets ? totals.kcal / targets.kcal : 0} size={126} stroke={9}>
            <AppText variant="metric" style={{ fontSize: 30 }}>
              {Math.round(totals.kcal)}
            </AppText>
            <AppText variant="label" style={{ fontSize: 8 }}>
              of {targets?.kcal ?? 0}
            </AppText>
          </ProgressRing>
          <View style={{ flex: 1, gap: 10 }}>
            <View style={{ gap: 2 }}>
              <AppText variant="label">Remaining</AppText>
              <AppText variant="metric" style={{ fontSize: 28, color: kcalLeft >= 0 ? palette.text : palette.red }}>
                {Math.abs(kcalLeft)} {kcalLeft >= 0 ? "left" : "over"}
              </AppText>
            </View>
            <MacroLine label="Protein" value={totals.protein} target={targets?.protein ?? 0} color={palette.ember} />
            <MacroLine label="Carbs" value={totals.carbs} target={targets?.carbs ?? 0} color={palette.amber} />
            <MacroLine label="Fat" value={totals.fat} target={targets?.fat ?? 0} color={palette.mint} />
          </View>
        </View>
        <Divider />
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", gap: 6 }}>
            <Pressable onPress={() => setOffset((value) => Math.min(13, value + 1))} style={styles.navBtn}>
              <MaterialCommunityIcons name="chevron-left" size={18} color={palette.textDim} />
            </Pressable>
            <Pressable onPress={() => setOffset((value) => Math.max(0, value - 1))} style={styles.navBtn} disabled={offset === 0}>
              <MaterialCommunityIcons name="chevron-right" size={18} color={offset === 0 ? palette.textMuted : palette.textDim} />
            </Pressable>
          </View>
          <AppText variant="caption">
            {totals.entries} items · {profile ? `${profile.goal.replace(/_/g, " ")} target` : ""}
          </AppText>
        </View>
      </Card>

      <Pressable
        onPress={() => router.push({ pathname: "/scan", params: { meal: mealForNow(), date } })}
        style={({ pressed }) => [styles.scanBanner, pressed && { opacity: 0.8 }]}
      >
        <View style={styles.scanIcon}>
          <MaterialCommunityIcons name="camera-outline" size={20} color={palette.ember} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="bodyStrong" style={{ fontSize: 13.5 }}>
            Scan a plate
          </AppText>
          <AppText variant="caption" style={{ fontSize: 10.5 }}>
            On-device estimate · photo never leaves your phone
          </AppText>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={18} color={palette.textMuted} />
      </Pressable>

      <SectionHeader
        title="Daily protocol"
        eyebrow={`${dateLabel} · hydration & supplements`}
      />
      <WellnessCard date={date} />

      {mealLabels.map((meal) => {
        const mealEntries = entries.filter((entry) => entry.meal === meal.key);
        const mealKcal = Math.round(mealEntries.reduce((sum, entry) => sum + entry.kcal, 0));
        return (
          <View key={meal.key} style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
                <AppText variant="h3">{meal.label}</AppText>
                <AppText variant="label">{mealKcal} kcal</AppText>
              </View>
              <Pressable onPress={() => setAddFor(meal.key)} hitSlop={8} style={styles.addBtn}>
                <MaterialCommunityIcons name="plus" size={16} color={palette.ember} />
              </Pressable>
            </View>
            {mealEntries.length === 0 ? (
              <Pressable onPress={() => setAddFor(meal.key)} style={styles.emptyMeal}>
                <AppText variant="caption">Nothing logged. Tap to add food.</AppText>
              </Pressable>
            ) : (
              <Card padded={false}>
                {mealEntries.map((entry, index) => (
                  <View key={entry.id}>
                    {index > 0 ? <Divider /> : null}
                    <View style={styles.foodRow}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
                          {entry.name}
                        </AppText>
                        <AppText variant="caption">
                          {Math.round(entry.grams)} g · P {Math.round(entry.protein)} · C {Math.round(entry.carbs)} · F {Math.round(entry.fat)}
                        </AppText>
                      </View>
                      <AppText variant="metricSmall" style={{ fontSize: 14 }}>
                        {Math.round(entry.kcal)}
                      </AppText>
                      <Pressable onPress={() => removeFood(entry.id)} hitSlop={8}>
                        <MaterialCommunityIcons name="close" size={14} color={palette.textMuted} />
                      </Pressable>
                    </View>
                  </View>
                ))}
              </Card>
            )}
          </View>
        );
      })}

      <SectionHeader title="14-day intake" eyebrow="Calories" />
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 3, height: 92 }}>
          {history.values.map((value, index) => {
            const peak = Math.max(targets?.kcal ?? 2400, ...history.values, 1);
            const ratio = value / peak;
            const over = targets ? value > targets.kcal * 1.05 : false;
            return (
              <View key={index} style={{ flex: 1, height: "100%", justifyContent: "flex-end" }}>
                <View style={{ height: `${Math.max(2, ratio * 100)}%`, backgroundColor: over ? palette.amber : palette.ember, opacity: index === history.values.length - 1 ? 1 : 0.55, borderRadius: 2 }} />
              </View>
            );
          })}
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <AppText variant="caption">14 days ago</AppText>
          <AppText variant="caption">
            avg {Math.round(history.values.reduce((sum, value) => sum + value, 0) / 14)} kcal
          </AppText>
        </View>
      </Card>

      <Pressable onPress={() => setExpanded((value) => !value)}>
        <Card style={{ gap: 8 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <AppText variant="label">How these targets were set</AppText>
            <MaterialCommunityIcons name={expanded ? "chevron-up" : "chevron-down"} size={16} color={palette.textMuted} />
          </View>
          <AppText variant="body" style={{ fontSize: 12.5 }}>
            BMR {targets?.bmr ?? 0} kcal · maintenance {targets?.tdee ?? 0} kcal · goal-adjusted {targets?.kcal ?? 0} kcal.
          </AppText>
          {expanded ? (
            <AppText variant="caption">
              Mifflin–St Jeor from your sex, age, height and bodyweight, multiplied by an activity factor and adjusted for your goal.
              Protein is set by goal ({profile?.goal === "lose_fat" ? "2.2" : "1.9–2.1"} g/kg), fat at 27% of calories, carbs fill the rest.
              Update your bodyweight in Profile when it changes by more than 2 kg.
            </AppText>
          ) : null}
        </Card>
      </Pressable>

      <Button label="Log food" size="lg" onPress={() => setAddFor(mealForNow())} />

      <AddFoodSheet
        visible={!!addFor}
        meal={addFor}
        date={date}
        onClose={() => setAddFor(null)}
        onAdd={(entry) => {
          addFood({ ...entry, date, meal: addFor ?? "snack" });
        }}
      />
    </Screen>
  );
}

function MacroLine({ label, value, target, color }: { label: string; value: number; target: number; color: string }) {
  const ratio = macroPct(value, target);
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <AppText variant="label" style={{ fontSize: 9 }}>
          {label}
        </AppText>
        <AppText variant="label" color={palette.textDim} style={{ fontSize: 9 }}>
          {Math.round(value)} / {Math.round(target)}
        </AppText>
      </View>
      <View style={styles.track}>
        <View style={{ height: "100%", width: `${Math.min(100, ratio * 100)}%`, backgroundColor: color, borderRadius: 3 }} />
      </View>
    </View>
  );
}

type NewEntry = Omit<FoodLogEntry, "id" | "createdAt" | "date" | "meal">;

function AddFoodSheet({
  visible,
  meal,
  date,
  onClose,
  onAdd,
}: {
  visible: boolean;
  meal: MealSlot | null;
  date: string;
  onClose: () => void;
  onAdd: (entry: NewEntry) => void;
}) {
  const [mode, setMode] = useState<"search" | "ai" | "custom">("search");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<FoodItem | null>(null);
  const [grams, setGrams] = useState(100);
  const [aiText, setAiText] = useState("");
  const [aiItems, setAiItems] = useState<AiMealItem[]>([]);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [custom, setCustom] = useState({ name: "", kcal: "", protein: "", carbs: "", fat: "" });
  const router = useRouter();

  const results = useMemo(() => searchFoods(query).slice(0, 24), [query]);
  const macros = selected ? scaleMacros(selected, grams) : null;

  const reset = () => {
    setSelected(null);
    setQuery("");
    setAiItems([]);
    setAiText("");
    setAiError(null);
    setCustom({ name: "", kcal: "", protein: "", carbs: "", fat: "" });
  };

  const runAi = async () => {
    if (aiText.trim().length < 3) return;
    setAiError(null);
    setAiBusy(true);
    try {
      const result = parseMealText(aiText);
      if (result.items.length > 0) {
        setAiItems(result.items);
        if (result.unmatched.length > 0) {
          setAiError(`Could not match: ${result.unmatched.slice(0, 3).join(", ")}.`);
        }
      } else {
        setAiError("No foods matched. Try simpler names, or use the food search.");
      }
    } catch {
      setAiError("Could not read that description. Add the meal manually.");
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={() => {
        reset();
        onClose();
      }}
      title={selected ? selected.name : "Add food"}
      subtitle={meal ? `${mealLabels.find((item) => item.key === meal)?.label} · ${date}` : date}
    >
      {selected ? (
        <View style={{ gap: 12 }}>
          <Stepper label="Amount" value={grams} onChange={setGrams} step={10} min={5} max={1500} unit="g" />
          <Card style={{ gap: 6 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <AppText variant="metric" style={{ fontSize: 30 }}>
                {macros?.kcal ?? 0}
              </AppText>
              <AppText variant="label">kcal</AppText>
            </View>
            <AppText variant="caption">
              P {macros?.protein ?? 0} g · C {macros?.carbs ?? 0} g · F {macros?.fat ?? 0} g · per 100 g: {selected.kcal} kcal
            </AppText>
          </Card>
          <Button
            label="Add to meal"
            size="lg"
            onPress={() => {
              if (!macros) return;
              onAdd({
                name: selected.name,
                foodId: selected.id,
                grams,
                kcal: macros.kcal,
                protein: macros.protein,
                carbs: macros.carbs,
                fat: macros.fat,
                source: "database",
              });
              reset();
              onClose();
            }}
          />
          <Button label="Back to search" variant="secondary" onPress={() => setSelected(null)} />
        </View>
      ) : (
        <>
          <Button
            label="Scan a plate instead"
            variant="secondary"
            icon={<MaterialCommunityIcons name="camera-outline" size={16} color={palette.text} />}
            onPress={() => {
              reset();
              onClose();
              router.push({ pathname: "/scan", params: { meal: meal ?? "snack", date } });
            }}
          />
          <SegmentedControl
            options={[
              { value: "search" as const, label: "Search" },
              { value: "ai" as const, label: "Describe" },
              { value: "custom" as const, label: "Custom" },
            ]}
            value={mode}
            onChange={setMode}
          />

          {mode === "search" ? (
            <View style={{ gap: 10 }}>
              <Field label="Food" value={query} onChangeText={setQuery} placeholder="Chicken, dal, oats…" />
              <View style={{ gap: 2 }}>
                {results.map((food) => (
                  <Pressable
                    key={food.id}
                    onPress={() => {
                      setSelected(food);
                      setGrams(food.servingGrams);
                    }}
                    style={({ pressed }) => [styles.resultRow, pressed && { opacity: 0.6 }]}
                  >
                    <View style={{ flex: 1 }}>
                      <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
                        {food.name}
                      </AppText>
                      <AppText variant="caption">
                        {food.servingLabel} · {food.kcal} kcal/100g
                      </AppText>
                    </View>
                    <AppText variant="label" color={palette.textDim}>
                      P {Math.round(food.protein)}
                    </AppText>
                  </Pressable>
                ))}
                {results.length === 0 ? <AppText variant="caption">No match. Use Custom.</AppText> : null}
              </View>
            </View>
          ) : null}

          {mode === "ai" ? (
            <View style={{ gap: 10 }}>
              <Field
                label="Describe what you ate"
                value={aiText}
                onChangeText={setAiText}
                placeholder="2 eggs, 2 rotis, dal and a glass of milk"
              />
              <Button label={aiBusy ? "Matching…" : "Estimate from text"} onPress={runAi} loading={aiBusy} />
              <AppText variant="caption" style={{ fontSize: 10 }}>
                Matched on the phone against the bundled food table. No cloud call.
              </AppText>
              {aiError ? (
                <AppText variant="caption" color={palette.amber}>
                  {aiError}
                </AppText>
              ) : null}
              {aiItems.length > 0 ? (
                <Card style={{ gap: 8 }}>
                  <AppText variant="label" color={palette.ember}>
                    Parsed items
                  </AppText>
                  {aiItems.map((item, index) => (
                    <View key={`${item.name}-${index}`} style={{ gap: 2 }}>
                      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                        <AppText variant="bodyStrong" style={{ fontSize: 12.5, flex: 1 }}>
                          {item.name}
                        </AppText>
                        <AppText variant="metricSmall" style={{ fontSize: 13 }}>
                          {Math.round(item.kcal)}
                        </AppText>
                      </View>
                      <AppText variant="caption">
                        {Math.round(item.grams)} g · P {Math.round(item.protein)} · C {Math.round(item.carbs)} · F {Math.round(item.fat)}
                      </AppText>
                    </View>
                  ))}
                  <Button
                    label="Add all items"
                    onPress={() => {
                      aiItems.forEach((item) =>
                        onAdd({
                          name: item.name,
                          foodId: null,
                          grams: Math.round(item.grams),
                          kcal: Math.round(item.kcal),
                          protein: Math.round(item.protein),
                          carbs: Math.round(item.carbs),
                          fat: Math.round(item.fat),
                          source: "ai",
                        }),
                      );
                      reset();
                      onClose();
                    }}
                  />
                </Card>
              ) : aiBusy ? (
                <View style={{ alignItems: "center", paddingVertical: 12 }}>
                  <ActivityIndicator color={palette.ember} />
                </View>
              ) : null}
            </View>
          ) : null}

          {mode === "custom" ? (
            <View style={{ gap: 10 }}>
              <Field label="Name" value={custom.name} onChangeText={(name) => setCustom((c) => ({ ...c, name }))} placeholder="Home-cooked meal" />
              <View style={{ flexDirection: "row", gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Field label="kcal" value={custom.kcal} onChangeText={(kcal) => setCustom((c) => ({ ...c, kcal }))} keyboardType="number-pad" />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Protein" value={custom.protein} onChangeText={(protein) => setCustom((c) => ({ ...c, protein }))} keyboardType="decimal-pad" />
                </View>
              </View>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Field label="Carbs" value={custom.carbs} onChangeText={(carbs) => setCustom((c) => ({ ...c, carbs }))} keyboardType="decimal-pad" />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Fat" value={custom.fat} onChangeText={(fat) => setCustom((c) => ({ ...c, fat }))} keyboardType="decimal-pad" />
                </View>
              </View>
              <Button
                label="Add"
                onPress={() => {
                  if (!custom.name.trim()) return;
                  onAdd({
                    name: custom.name.trim(),
                    foodId: null,
                    grams: 0,
                    kcal: Number(custom.kcal) || 0,
                    protein: Number(custom.protein) || 0,
                    carbs: Number(custom.carbs) || 0,
                    fat: Number(custom.fat) || 0,
                    source: "custom",
                  });
                  reset();
                  onClose();
                }}
              />
            </View>
          ) : null}
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  navBtn: { width: 30, height: 30, alignItems: "center", justifyContent: "center", borderRadius: 999, borderWidth: 1, borderColor: palette.hairline },
  addBtn: { width: 30, height: 30, alignItems: "center", justifyContent: "center", borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,90,31,0.4)", backgroundColor: "rgba(255,90,31,0.08)" },
  scanBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: "rgba(255,90,31,0.28)",
    backgroundColor: "rgba(255,90,31,0.06)",
  },
  scanIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,90,31,0.12)",
  },
  emptyMeal: { borderWidth: 1, borderStyle: "dashed", borderColor: palette.hairline, borderRadius: radius.md, padding: 12 },
  foodRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 10 },
  track: { height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.07)", overflow: "hidden" },
  resultRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.05)" },
});
