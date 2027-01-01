import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import type { AiMealItem, MealSlot } from "@shared/domain";

import { BackHeader } from "@/components/app-header";
import { AppText } from "@/components/ui/text";
import { Button, Card, Chip, Divider } from "@/components/ui/primitives";
import { Field } from "@/components/ui/form";
import { Screen } from "@/components/ui/screen";
import { palette, radius } from "@/lib/design/tokens";
import { mealForNow, mealLabels, todayKey } from "@/lib/domain/nutrition";
import { parseMealText } from "@/lib/domain/meal-text";
import { useAppStore } from "@/lib/store/useAppStore";
import { estimateFromLabels, scaleEstimate, standardPlateEstimate } from "@/lib/vision/food-labels";
import { labelFoodImage } from "@/lib/vision/labeler";
import type { VisionLabel } from "@/lib/vision/types";

type Portion = "small" | "regular" | "large";

const PORTION_FACTOR: Record<Portion, number> = { small: 0.7, regular: 1, large: 1.35 };

const isMeal = (value: unknown): value is MealSlot =>
  value === "breakfast" || value === "lunch" || value === "dinner" || value === "snack";

export default function ScanScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ meal?: string; date?: string }>();
  const addFood = useAppStore((state) => state.addFood);

  const [meal, setMeal] = useState<MealSlot>(() => (isMeal(params.meal) ? params.meal : mealForNow()));
  const date = typeof params.date === "string" && params.date.length > 0 ? params.date : todayKey();
  const [photo, setPhoto] = useState<string | null>(null);
  const [hint, setHint] = useState("");
  const [labels, setLabels] = useState<VisionLabel[]>([]);
  const [items, setItems] = useState<AiMealItem[]>([]);
  const [portion, setPortion] = useState<Portion>("regular");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scannerNote, setScannerNote] = useState<string | null>(null);
  const [unmatched, setUnmatched] = useState<string[]>([]);

  const factor = PORTION_FACTOR[portion];
  const displayed = useMemo(() => scaleEstimate(items, factor), [items, factor]);
  const total = useMemo(
    () =>
      displayed.reduce(
        (sum, item) => ({
          kcal: sum.kcal + item.kcal,
          protein: sum.protein + item.protein,
          carbs: sum.carbs + item.carbs,
          fat: sum.fat + item.fat,
        }),
        { kcal: 0, protein: 0, carbs: 0, fat: 0 },
      ),
    [displayed],
  );

  const choosePhoto = async (source: "camera" | "library") => {
    setError(null);
    setScannerNote(null);
    try {
      if (source === "camera") {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setError("Camera access is off. Turn it on in Android settings, or choose a photo instead.");
          return;
        }
      } else {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          setError("Photo access is off. Turn it on in Android settings.");
          return;
        }
      }

      const result =
        source === "camera"
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ["images"],
              quality: 0.7,
              allowsEditing: false,
              exif: false,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ["images"],
              quality: 0.7,
              allowsEditing: false,
              exif: false,
            });

      if (result.canceled || !result.assets?.[0]?.uri) return;
      const resized = await ImageManipulator.manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: 1024 } }],
        { compress: 0.65, format: ImageManipulator.SaveFormat.JPEG },
      );
      setPhoto(resized.uri);
      setItems([]);
      setLabels([]);
      setUnmatched([]);
      setPortion("regular");
    } catch {
      setError("Could not open that image. Try the camera or a different photo.");
    }
  };

  const estimateFromText = (text: string): AiMealItem[] => {
    const parsed = parseMealText(text);
    setUnmatched(parsed.unmatched);
    return parsed.items;
  };

  const scan = async () => {
    if (!photo || busy) return;
    setBusy(true);
    setError(null);
    setScannerNote(null);
    try {
      const result = await labelFoodImage(photo);
      setLabels(result.labels);
      if (!result.available) {
        setScannerNote(result.reason ?? "On-device labeling is unavailable in this build.");
        if (hint.trim().length >= 3) {
          const parsedItems = estimateFromText(hint);
          if (parsedItems.length > 0) setItems(parsedItems);
        }
        return;
      }

      const estimate = estimateFromLabels(result.labels);
      let next = estimate.items;
      if (hint.trim().length >= 3) {
        const parsedItems = estimateFromText(hint);
        if (parsedItems.length > 0) next = parsedItems;
      } else {
        setUnmatched([]);
      }

      if (next.length === 0) {
        setError("No food detected in that photo. Try a clearer shot, or describe the plate below.");
        setItems([]);
        return;
      }
      setItems(next);
    } catch {
      setError("The scanner could not read that photo. Try again or describe the plate.");
    } finally {
      setBusy(false);
    }
  };

  const useDescription = () => {
    setError(null);
    setScannerNote(null);
    const parsedItems = estimateFromText(hint);
    if (parsedItems.length === 0) {
      setError("No foods matched. Try naming them simply: 2 rotis, dal, a glass of milk.");
      return;
    }
    setItems(parsedItems);
    setLabels([]);
    setPortion("regular");
  };

  const useStandardPlate = () => {
    setItems(standardPlateEstimate());
    setLabels([]);
    setUnmatched([]);
    setPortion("regular");
    setScannerNote("Started from a mixed-plate estimate. Adjust the rows to match your plate.");
  };

  const adjustGrams = (index: number, delta: number) => {
    setItems((current) =>
      current.map((item, itemIndex) => {
        if (itemIndex !== index) return item;
        const grams = Math.max(10, Math.min(1500, Math.round((item.grams + delta) / 10) * 10));
        return scaleEstimate([item], grams / Math.max(1, item.grams))[0] ?? item;
      }),
    );
    setPortion("regular");
  };

  const removeItem = (index: number) => {
    setItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const logMeal = () => {
    if (displayed.length === 0) return;
    displayed.forEach((item) => {
      addFood({
        name: item.name,
        foodId: null,
        grams: Math.round(item.grams),
        kcal: Math.round(item.kcal),
        protein: Math.round(item.protein * 10) / 10,
        carbs: Math.round(item.carbs * 10) / 10,
        fat: Math.round(item.fat * 10) / 10,
        source: "ai",
        date,
        meal,
      });
    });
    router.back();
  };

  return (
    <Screen glow>
      <BackHeader title="Scan a meal" />

      <View style={{ gap: 6 }}>
        <AppText variant="display">Point. Estimate. Log.</AppText>
        <AppText variant="body">
          The photo is read on your phone with an on-device food labeler. Nothing is uploaded, no account is needed,
          and the estimate stays editable.
        </AppText>
      </View>

      <Card style={{ gap: 12 }}>
        {photo ? (
          <View style={{ gap: 10 }}>
            <Image
              source={{ uri: photo }}
              style={{ width: "100%", height: 220, borderRadius: radius.md, backgroundColor: palette.bg }}
              contentFit="cover"
            />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button label="Retake" variant="secondary" size="sm" onPress={() => choosePhoto("camera")} style={{ flex: 1 }} />
              <Button label="Choose another" variant="ghost" size="sm" onPress={() => choosePhoto("library")} style={{ flex: 1 }} />
            </View>
          </View>
        ) : (
          <View style={styles.dropzone}>
            <View style={styles.cameraIcon}>
              <MaterialCommunityIcons name="camera-outline" size={26} color={palette.ember} />
            </View>
            <AppText variant="h3" align="center">
              Frame the whole plate
            </AppText>
            <AppText variant="caption" align="center" style={{ maxWidth: 280 }}>
              Shoot from above in good light. Include drinks and sides so the estimate is less optimistic.
            </AppText>
            <View style={{ flexDirection: "row", gap: 8, width: "100%" }}>
              <Button label="Take photo" onPress={() => choosePhoto("camera")} style={{ flex: 1 }} />
              <Button label="Gallery" variant="secondary" onPress={() => choosePhoto("library")} style={{ flex: 1 }} />
            </View>
          </View>
        )}

        <Field
          label="What's on the plate? (optional)"
          value={hint}
          onChangeText={setHint}
          placeholder="2 rotis, dal, a glass of milk"
        />
        <AppText variant="caption" style={{ fontSize: 10.5 }}>
          Adding a short description sharpens the estimate. It is parsed on the phone too.
        </AppText>

        <Button
          label={busy ? "Reading the plate…" : "Scan on this phone"}
          onPress={scan}
          loading={busy}
          disabled={!photo}
          size="lg"
          icon={!busy ? <MaterialCommunityIcons name="camera-iris" size={17} color={palette.black} /> : undefined}
        />
        {error ? (
          <AppText variant="caption" color={palette.amber}>
            {error}
          </AppText>
        ) : null}
        {scannerNote ? (
          <Card style={{ gap: 6, backgroundColor: palette.elevated }}>
            <AppText variant="label" color={palette.amber}>
              Scanner note
            </AppText>
            <AppText variant="caption">{scannerNote}</AppText>
          </Card>
        ) : null}
        <View style={{ gap: 8 }}>
          <Button label="Estimate from description" variant="secondary" size="sm" onPress={useDescription} />
          <Button label="Use a standard plate" variant="ghost" size="sm" onPress={useStandardPlate} />
        </View>
      </Card>

      {labels.length > 0 ? (
        <Card style={{ gap: 8 }}>
          <AppText variant="label">Detected on the phone</AppText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {labels.slice(0, 6).map((label) => (
              <Chip key={`${label.text}-${label.index ?? label.confidence}`} label={`${label.text} · ${Math.round(label.confidence * 100)}%`} />
            ))}
          </View>
        </Card>
      ) : null}

      {items.length > 0 ? (
        <>
          <Card accent style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
              <View style={{ gap: 2 }}>
                <AppText variant="label" color={palette.ember}>
                  On-device estimate
                </AppText>
                <AppText variant="metric" style={{ fontSize: 34 }}>
                  {Math.round(total.kcal)}
                  <AppText variant="label"> kcal</AppText>
                </AppText>
              </View>
              <View style={{ alignItems: "flex-end", gap: 2 }}>
                <AppText variant="caption">
                  P {Math.round(total.protein)} g · C {Math.round(total.carbs)} g
                </AppText>
                <AppText variant="caption">F {Math.round(total.fat)} g</AppText>
              </View>
            </View>

            <Divider />

            <View style={{ flexDirection: "row", gap: 6 }}>
              {(["small", "regular", "large"] as Portion[]).map((value) => (
                <Chip
                  key={value}
                  label={value === "small" ? "Small −30%" : value === "large" ? "Large +35%" : "Regular"}
                  active={portion === value}
                  onPress={() => setPortion(value)}
                />
              ))}
            </View>

            <View style={{ gap: 4 }}>
              {displayed.map((item, index) => (
                <View key={`${item.name}-${index}`} style={styles.itemRow}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
                      {item.name}
                    </AppText>
                    <AppText variant="caption">
                      {Math.round(item.grams)} g · P {Math.round(item.protein)} · C {Math.round(item.carbs)} · F {Math.round(item.fat)}
                    </AppText>
                  </View>
                  <View style={styles.stepper}>
                    <Pressable onPress={() => adjustGrams(index, -10)} hitSlop={6} style={styles.stepBtn}>
                      <AppText variant="label" color={palette.textDim}>
                        −
                      </AppText>
                    </Pressable>
                    <AppText variant="label" color={palette.textDim} style={{ minWidth: 28, textAlign: "center" }}>
                      {Math.round(item.grams)}
                    </AppText>
                    <Pressable onPress={() => adjustGrams(index, 10)} hitSlop={6} style={styles.stepBtn}>
                      <AppText variant="label" color={palette.textDim}>
                        +
                      </AppText>
                    </Pressable>
                  </View>
                  <AppText variant="metricSmall" style={{ fontSize: 14, minWidth: 38, textAlign: "right" }}>
                    {Math.round(item.kcal)}
                  </AppText>
                  <Pressable onPress={() => removeItem(index)} hitSlop={8}>
                    <MaterialCommunityIcons name="close" size={14} color={palette.textMuted} />
                  </Pressable>
                </View>
              ))}
            </View>

            {unmatched.length > 0 ? (
              <AppText variant="caption" color={palette.amber}>
                Could not match: {unmatched.slice(0, 4).join(", ")}
              </AppText>
            ) : null}

            <AppText variant="label">Add to</AppText>
            <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
              {mealLabels.map((option) => (
                <Chip key={option.key} label={option.label} active={meal === option.key} onPress={() => setMeal(option.key)} />
              ))}
            </View>

            <Button label={`Log ${Math.round(total.kcal)} kcal`} size="lg" onPress={logMeal} />
            <AppText variant="caption" style={{ fontSize: 10 }}>
              Estimates are approximate. Adjust the rows before logging if the portion looks off.
            </AppText>
          </Card>
        </>
      ) : null}

      <Card style={{ gap: 6 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <MaterialCommunityIcons name="shield-lock-outline" size={15} color={palette.mint} />
          <AppText variant="label" color={palette.mint}>
            Private by design
          </AppText>
        </View>
        <AppText variant="caption" style={{ fontSize: 10.5 }}>
          The photo stays in this app. The labeler runs from the Android build, and the food matching uses the
          bundled database. No cloud, no subscription, no API key.
        </AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  dropzone: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: palette.hairlineStrong,
    borderRadius: radius.md,
    padding: 16,
    gap: 10,
    alignItems: "center",
  },
  cameraIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,90,31,0.10)",
    borderWidth: 1,
    borderColor: "rgba(255,90,31,0.3)",
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)",
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: palette.hairline,
    borderRadius: 999,
    paddingHorizontal: 2,
  },
  stepBtn: { width: 24, height: 26, alignItems: "center", justifyContent: "center" },
});
