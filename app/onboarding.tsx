import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type {
  ActivityLevel,
  EquipmentKey,
  Experience,
  Goal,
  Profile,
  Sex,
  UnitSystem,
} from "@shared/domain";

import { palette, radius } from "@/lib/design/tokens";
import { computeTargets } from "@/lib/domain/nutrition";
import { useAppStore } from "@/lib/store/useAppStore";
import { demoProfile } from "@/lib/store/demo";
import { Wordmark } from "@/components/app-header";
import { AppText } from "@/components/ui/text";
import { Button } from "@/components/ui/primitives";
import { Field, OptionGrid, SegmentedControl, StepBar } from "@/components/ui/form";

const GOALS: Array<{ value: Goal; label: string; hint: string }> = [
  { value: "build_muscle", label: "Build muscle", hint: "Hypertrophy focus" },
  { value: "get_stronger", label: "Get stronger", hint: "Heavy, low reps" },
  { value: "lose_fat", label: "Lose fat", hint: "Deficit + volume" },
  { value: "recomp", label: "Recomp", hint: "Lean out, keep size" },
  { value: "general_health", label: "General health", hint: "Sustainable habit" },
];

const EXPERIENCE: Array<{ value: Experience; label: string; hint: string }> = [
  { value: "beginner", label: "Beginner", hint: "Under 1 year" },
  { value: "intermediate", label: "Intermediate", hint: "1–3 years" },
  { value: "advanced", label: "Advanced", hint: "3+ years" },
];

const EQUIPMENT: Array<{ value: EquipmentKey; label: string }> = [
  { value: "barbell", label: "Barbell" },
  { value: "dumbbell", label: "Dumbbells" },
  { value: "machine", label: "Machines" },
  { value: "cable", label: "Cables" },
  { value: "kettlebell", label: "Kettlebells" },
  { value: "bands", label: "Bands" },
  { value: "bodyweight", label: "Bodyweight" },
];

const ACTIVITY: Array<{ value: ActivityLevel; label: string; hint: string }> = [
  { value: "sedentary", label: "Desk job", hint: "Little movement" },
  { value: "light", label: "Light", hint: "Some walking" },
  { value: "moderate", label: "Moderate", hint: "Active most days" },
  { value: "very", label: "Very active", hint: "On your feet" },
  { value: "extra", label: "Athlete", hint: "Two sessions a day" },
];

const INJURIES = ["shoulder", "lower back", "knee", "elbow", "wrist", "hip", "ankle", "neck"];

const STEPS = ["You", "Body", "Training", "Context"];

export default function Onboarding() {
  const router = useRouter();
  const setProfile = useAppStore((state) => state.setProfile);
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [sex, setSex] = useState<Sex>("male");
  const [units, setUnits] = useState<UnitSystem>("metric");
  const [age, setAge] = useState("27");
  const [heightCm, setHeightCm] = useState("178");
  const [weightKg, setWeightKg] = useState("78");
  const [goal, setGoal] = useState<Goal>("build_muscle");
  const [experience, setExperience] = useState<Experience>("intermediate");
  const [days, setDays] = useState(4);
  const [minutes, setMinutes] = useState(60);
  const [equipment, setEquipment] = useState<EquipmentKey[]>(["barbell", "dumbbell", "machine", "cable", "bodyweight"]);
  const [activity, setActivity] = useState<ActivityLevel>("moderate");
  const [injuries, setInjuries] = useState<string[]>([]);

  const heightValue = units === "metric" ? heightCm : `${Math.round(Number(heightCm) / 2.54)}`;
  const weightValue = units === "metric" ? weightKg : `${Math.round(Number(weightKg) * 2.2046)}`;

  const updateHeight = (value: string) => {
    if (units === "metric") setHeightCm(value);
    else setHeightCm(value ? `${Math.round(Number(value) * 2.54)}` : "");
  };
  const updateWeight = (value: string) => {
    if (units === "metric") setWeightKg(value);
    else setWeightKg(value ? `${Math.round(Number(value) / 2.2046)}` : "");
  };

  const preview = useMemo<Profile>(() => {
    const base: Profile = {
      name: name.trim() || "Athlete",
      sex,
      age: Number(age) || 27,
      heightCm: Number(heightCm) || 178,
      weightKg: Number(weightKg) || 78,
      goal,
      experience,
      daysPerWeek: days,
      sessionMinutes: minutes,
      equipment,
      activity,
      injuries,
      unitSystem: units,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    return base;
  }, [name, sex, age, heightCm, weightKg, goal, experience, days, minutes, equipment, activity, injuries, units]);

  const targets = computeTargets(preview);

  const toggle = <T,>(list: T[], value: T): T[] =>
    list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

  const seedDemo = useAppStore((state) => state.seedDemo);

  const finish = () => {
    setProfile({ ...preview, name: preview.name, createdAt: Date.now(), updatedAt: Date.now() });
    router.replace("/(tabs)");
  };

  const canContinue = step < 3 || equipment.length > 0;

  return (
    <SafeAreaView style={styles.root} edges={["top", "left", "right"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}>
          <Wordmark size={20} />
          <AppText variant="label">
            {`0${step + 1} / 0${STEPS.length}`}
          </AppText>
        </View>
        <View style={{ paddingHorizontal: 20, paddingBottom: 14 }}>
          <StepBar step={step} total={STEPS.length} />
        </View>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {step === 0 ? (
            <View style={{ gap: 22 }}>
              <View style={{ gap: 8 }}>
                <AppText variant="display">Set the baseline.</AppText>
                <AppText variant="body">
                  Every number Forge shows you is scaled to your age, bodyweight and sex. Get these right once.
                </AppText>
              </View>
              <Field label="Name" value={name} onChangeText={setName} placeholder="What should the app call you?" />
              <OptionGrid
                label="Sex (used for strength curves and calorie math)"
                options={[
                  { value: "male" as Sex, label: "Male" },
                  { value: "female" as Sex, label: "Female" },
                ]}
                value={sex}
                onChange={(value) => setSex(value)}
              />
              <Field label="Age" value={age} onChangeText={setAge} keyboardType="number-pad" suffix="years" />
            </View>
          ) : null}

          {step === 1 ? (
            <View style={{ gap: 22 }}>
              <View style={{ gap: 8 }}>
                <AppText variant="display">Your frame.</AppText>
                <AppText variant="body">
                  Bodyweight sets your relative strength standard. Height feeds your calorie estimate.
                </AppText>
              </View>
              <SegmentedControl
                options={[
                  { value: "metric" as UnitSystem, label: "Metric" },
                  { value: "imperial" as UnitSystem, label: "Imperial" },
                ]}
                value={units}
                onChange={setUnits}
              />
              <Field
                label="Height"
                value={heightValue}
                onChangeText={updateHeight}
                keyboardType="number-pad"
                suffix={units === "metric" ? "cm" : "in"}
              />
              <Field
                label="Bodyweight"
                value={weightValue}
                onChangeText={updateWeight}
                keyboardType="decimal-pad"
                suffix={units === "metric" ? "kg" : "lb"}
              />
              <View style={styles.note}>
                <AppText variant="label" color={palette.ember}>
                  Targets preview
                </AppText>
                <AppText variant="metricSmall" style={{ fontSize: 22 }}>
                  {targets.kcal} kcal · {targets.protein} g protein
                </AppText>
                <AppText variant="caption">
                  BMR {targets.bmr} · maintenance {targets.tdee} · {targets.carbs} g carbs · {targets.fat} g fat
                </AppText>
              </View>
            </View>
          ) : null}

          {step === 2 ? (
            <View style={{ gap: 22 }}>
              <View style={{ gap: 8 }}>
                <AppText variant="display">How you train.</AppText>
                <AppText variant="body">
                  This sets your split, volume and rep ranges. You can change it any time.
                </AppText>
              </View>
              <OptionGrid label="Primary goal" options={GOALS} value={goal} onChange={setGoal} />
              <OptionGrid label="Experience" options={EXPERIENCE} value={experience} onChange={setExperience} columns={3} />
              <View style={{ gap: 8 }}>
                <AppText variant="label">Days per week</AppText>
                <View style={styles.pillRow}>
                  {[2, 3, 4, 5, 6].map((value) => (
                    <AppText
                      key={value}
                      onPress={() => setDays(value)}
                      variant="bodyStrong"
                      style={[styles.pill, days === value && styles.pillActive, days === value && { color: palette.black }]}
                    >
                      {value}
                    </AppText>
                  ))}
                </View>
              </View>
              <View style={{ gap: 8 }}>
                <AppText variant="label">Session length</AppText>
                <View style={styles.pillRow}>
                  {[30, 45, 60, 75, 90].map((value) => (
                    <AppText
                      key={value}
                      onPress={() => setMinutes(value)}
                      variant="bodyStrong"
                      style={[styles.pill, minutes === value && styles.pillActive, minutes === value && { color: palette.black }]}
                    >
                      {value}m
                    </AppText>
                  ))}
                </View>
              </View>
            </View>
          ) : null}

          {step === 3 ? (
            <View style={{ gap: 22 }}>
              <View style={{ gap: 8 }}>
                <AppText variant="display">Equipment and limits.</AppText>
                <AppText variant="body">
                  The plan engine only programs what you can actually load. Injuries remove movements that stress them.
                </AppText>
              </View>
              <OptionGrid
                label="Available equipment"
                options={EQUIPMENT}
                value={equipment}
                onChange={(value) => setEquipment((current) => toggle(current, value))}
              />
              <OptionGrid label="Daily activity outside training" options={ACTIVITY} value={activity} onChange={setActivity} />
              <OptionGrid
                label="Injuries or painful areas"
                options={INJURIES.map((injury) => ({ value: injury, label: injury.replace(/^\w/, (c) => c.toUpperCase()) }))}
                value={injuries}
                onChange={(value) => setInjuries((current) => toggle(current, value))}
              />
              <View style={styles.note}>
                <AppText variant="label" color={palette.ember}>
                  Starting point
                </AppText>
                <AppText variant="metricSmall" style={{ fontSize: 20 }}>
                  {days}-day split · {minutes} min · {targets.kcal} kcal
                </AppText>
                <AppText variant="caption">
                  {experience} · {goal.replace(/_/g, " ")} · {equipment.length} equipment types
                </AppText>
              </View>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          <View style={{ flexDirection: "row", gap: 10 }}>
            {step > 0 ? (
              <Button label="Back" variant="secondary" onPress={() => setStep((current) => current - 1)} style={{ flex: 1 }} />
            ) : null}
            <Button
              label={step === 3 ? "Enter Forge" : "Continue"}
              onPress={() => (step === 3 ? finish() : setStep((current) => current + 1))}
              disabled={!canContinue}
              style={{ flex: 2 }}
            />
          </View>
          <Button
            label="Skip setup · load sample athlete"
            variant="ghost"
            onPress={() => {
              setProfile(demoProfile());
              seedDemo();
              router.replace("/(tabs)");
            }}
          />
          <AppText variant="caption" align="center">
            Data stays on this device. No account needed.
          </AppText>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  scroll: { paddingHorizontal: 20, paddingBottom: 32, gap: 20 },
  footer: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14, gap: 10, borderTopWidth: 1, borderTopColor: palette.hairline },
  note: {
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.hairline,
    padding: 14,
    gap: 4,
  },
  pillRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  pill: {
    minWidth: 54,
    textAlign: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: palette.hairline,
    backgroundColor: palette.surface,
    overflow: "hidden",
  },
  pillActive: { backgroundColor: palette.ember, borderColor: palette.ember },
});
