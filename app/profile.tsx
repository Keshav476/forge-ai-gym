import { MaterialCommunityIcons } from "@expo/vector-icons";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, Share, StyleSheet, View } from "react-native";

import type { ActivityLevel, EquipmentKey, Experience, Goal, Sex, UnitSystem } from "@shared/domain";

import { BackHeader } from "@/components/app-header";
import { AppText } from "@/components/ui/text";
import { Badge, Button, Card, Chip, Divider } from "@/components/ui/primitives";
import { Field, OptionGrid, SegmentedControl } from "@/components/ui/form";
import { TierBadge } from "@/components/ui/ring";
import { Screen, SectionHeader } from "@/components/ui/screen";
import { palette, tierColors } from "@/lib/design/tokens";
import { EQUIPMENT_LABEL } from "@/lib/domain/plan";
import { useAppStore } from "@/lib/store/useAppStore";
import { useStrength, useTargets } from "@/lib/store/selectors";
import { formatHeight, formatWeight, initials } from "@/lib/utils/format";

const INJURIES = ["shoulder", "lower back", "knee", "elbow", "wrist", "hip", "ankle", "neck"];
const GOALS: Array<{ value: Goal; label: string; hint: string }> = [
  { value: "build_muscle", label: "Build muscle", hint: "hypertrophy bias" },
  { value: "lose_fat", label: "Lose fat", hint: "deficit + protein" },
  { value: "get_stronger", label: "Get stronger", hint: "low reps, high load" },
  { value: "recomp", label: "Recomp", hint: "maintenance" },
  { value: "general_health", label: "General health", hint: "balanced" },
];
const ACTIVITY: Array<{ value: ActivityLevel; label: string; hint: string }> = [
  { value: "sedentary", label: "Sedentary", hint: "desk, no walking" },
  { value: "light", label: "Light", hint: "1–2 sessions" },
  { value: "moderate", label: "Moderate", hint: "3–4 sessions" },
  { value: "very", label: "Very active", hint: "5–6 sessions" },
  { value: "extra", label: "Athlete", hint: "2× daily" },
];

export default function ProfileScreen() {
  const router = useRouter();
  const profile = useAppStore((state) => state.profile);
  const patchProfile = useAppStore((state) => state.patchProfile);
  const seedDemo = useAppStore((state) => state.seedDemo);
  const resetAll = useAppStore((state) => state.resetAll);
  const strength = useStrength();
  const targets = useTargets();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile?.name ?? "");
  const [age, setAge] = useState(String(profile?.age ?? ""));
  const [height, setHeight] = useState(String(profile?.heightCm ?? ""));
  const [weight, setWeight] = useState(String(profile?.weightKg ?? ""));
  const [sex, setSex] = useState<Sex>(profile?.sex ?? "male");
  const [goal, setGoal] = useState<Goal>(profile?.goal ?? "build_muscle");
  const [experience, setExperience] = useState<Experience>(profile?.experience ?? "intermediate");
  const [activity, setActivity] = useState<ActivityLevel>(profile?.activity ?? "moderate");
  const [days, setDays] = useState(profile?.daysPerWeek ?? 4);
  const [minutes, setMinutes] = useState(profile?.sessionMinutes ?? 60);
  const [equipment, setEquipment] = useState<EquipmentKey[]>(profile?.equipment ?? ["barbell", "dumbbell", "bodyweight"]);
  const [injuries, setInjuries] = useState<string[]>(profile?.injuries ?? []);
  const [units, setUnits] = useState<UnitSystem>(profile?.unitSystem ?? "metric");

  const exportData = async () => {
    const state = useAppStore.getState();
    const payload = {
      app: "Forge AI Gym",
      version: Constants.expoConfig?.version ?? "1.1.0",
      exportedAt: new Date().toISOString(),
      profile: state.profile,
      sessions: state.sessions,
      plans: state.plans,
      activePlanId: state.activePlanId,
      foods: state.foods,
      rankHistory: state.rankHistory,
      weightLog: state.weightLog,
      dailyLogs: state.dailyLogs,
      routines: state.routines,
      measurements: state.measurements,
      rehab: state.rehab,
    };
    try {
      await Share.share({
        title: "Forge backup",
        message: JSON.stringify(payload, null, 2),
      });
    } catch {
      Alert.alert("Export failed", "The share sheet could not open. Try again from the Android share menu.");
    }
  };

  if (!profile) return null;
  const tier = tierColors[strength.tier] ?? tierColors.ember;

  const toggle = <T,>(list: T[], value: T): T[] => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);

  const save = () => {
    const nextAge = Number(age);
    const nextHeight = Number(height);
    const nextWeight = Number(weight);
    if (!name.trim() || !Number.isFinite(nextAge) || nextAge < 13 || nextAge > 90) {
      Alert.alert("Check your details", "A name and an age between 13 and 90 are required.");
      return;
    }
    if (!Number.isFinite(nextHeight) || nextHeight < 120 || nextHeight > 230) {
      Alert.alert("Check your height", "Height must be between 120 and 230 cm.");
      return;
    }
    if (!Number.isFinite(nextWeight) || nextWeight < 35 || nextWeight > 250) {
      Alert.alert("Check your weight", "Weight must be between 35 and 250 kg.");
      return;
    }
    patchProfile({
      name: name.trim(),
      age: Math.round(nextAge),
      heightCm: Math.round(nextHeight),
      weightKg: Math.round(nextWeight * 10) / 10,
      sex,
      goal,
      experience,
      activity,
      daysPerWeek: days,
      sessionMinutes: minutes,
      equipment,
      injuries,
      unitSystem: units,
    });
    setEditing(false);
  };

  return (
    <Screen glow>
      <BackHeader
        title="Profile"
        right={
          <AppText variant="label" color={palette.ember} onPress={() => setEditing((value) => !value)}>
            {editing ? "Cancel" : "Edit"}
          </AppText>
        }
      />

      <Card style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <View style={styles.avatar}>
          <AppText style={{ fontFamily: "BarlowCondensed_700Bold", fontSize: 24, color: palette.ember }}>
            {initials(profile.name)}
          </AppText>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="h2">{profile.name}</AppText>
          <AppText variant="caption">
            {profile.age} y · {profile.sex} · {formatHeight(profile.heightCm, profile.unitSystem)} · {formatWeight(profile.weightKg, profile.unitSystem)}
          </AppText>
          <View style={{ flexDirection: "row", gap: 6, paddingTop: 4 }}>
            <Badge label={strength.tier} color={tier.text} bg={`${tier.base}22`} />
            <Badge label={profile.goal.replace(/_/g, " ")} color={palette.textDim} bg={palette.elevated} />
          </View>
        </View>
        <TierBadge tier={strength.tier} size={46} />
      </Card>

      {targets ? (
        <Card style={{ gap: 8 }}>
          <AppText variant="label">Daily targets</AppText>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Metric label="kcal" value={`${targets.kcal}`} />
            <Metric label="protein" value={`${targets.protein}g`} />
            <Metric label="carbs" value={`${targets.carbs}g`} />
            <Metric label="fat" value={`${targets.fat}g`} />
          </View>
          <AppText variant="caption" style={{ fontSize: 10 }}>
            BMR {targets.bmr} · TDEE {targets.tdee} kcal · recalculated whenever your profile changes.
          </AppText>
        </Card>
      ) : null}

      {editing ? (
        <Card style={{ gap: 14 }}>
          <Field label="Name" value={name} onChangeText={setName} placeholder="Keshav" maxLength={24} />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Field label="Age" value={age} onChangeText={setAge} keyboardType="number-pad" suffix="yrs" />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Height" value={height} onChangeText={setHeight} keyboardType="number-pad" suffix="cm" />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Weight" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" suffix="kg" />
            </View>
          </View>
          <SegmentedControl
            options={[
              { value: "male", label: "Male" },
              { value: "female", label: "Female" },
            ]}
            value={sex}
            onChange={setSex}
          />
          <OptionGrid label="Goal" options={GOALS} value={goal} onChange={setGoal} />
          <OptionGrid
            label="Experience"
            options={[
              { value: "beginner", label: "Beginner", hint: "under 1 year" },
              { value: "intermediate", label: "Intermediate", hint: "1–3 years" },
              { value: "advanced", label: "Advanced", hint: "3+ years" },
            ]}
            value={experience}
            onChange={setExperience}
          />
          <OptionGrid label="Activity outside the gym" options={ACTIVITY} value={activity} onChange={setActivity} />
          <View style={{ gap: 8 }}>
            <AppText variant="label">Training days per week</AppText>
            <View style={{ flexDirection: "row", gap: 6 }}>
              {[2, 3, 4, 5, 6].map((value) => (
                <Chip key={value} label={`${value}`} active={days === value} onPress={() => setDays(value)} />
              ))}
            </View>
          </View>
          <View style={{ gap: 8 }}>
            <AppText variant="label">Session length</AppText>
            <View style={{ flexDirection: "row", gap: 6 }}>
              {[30, 45, 60, 75, 90].map((value) => (
                <Chip key={value} label={`${value}m`} active={minutes === value} onPress={() => setMinutes(value)} />
              ))}
            </View>
          </View>
          <View style={{ gap: 8 }}>
            <AppText variant="label">Equipment</AppText>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {(Object.keys(EQUIPMENT_LABEL) as EquipmentKey[]).map((key) => (
                <Chip key={key} label={EQUIPMENT_LABEL[key]} active={equipment.includes(key)} onPress={() => setEquipment((current) => toggle(current, key))} />
              ))}
            </View>
          </View>
          <View style={{ gap: 8 }}>
            <AppText variant="label">Injuries or painful areas</AppText>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {INJURIES.map((injury) => (
                <Chip
                  key={injury}
                  label={injury}
                  active={injuries.includes(injury)}
                  onPress={() => setInjuries((current) => toggle(current, injury))}
                />
              ))}
            </View>
            <AppText variant="caption" style={{ fontSize: 10 }}>
              Selected areas remove the movements that load them from generated plans.
            </AppText>
          </View>
          <SegmentedControl
            options={[
              { value: "metric", label: "Metric" },
              { value: "imperial", label: "Imperial" },
            ]}
            value={units}
            onChange={setUnits}
          />
          <Button label="Save changes" onPress={save} />
        </Card>
      ) : null}

      <SectionHeader title="Shortcuts" eyebrow="Jump to" />
      <Card padded={false}>
        {[
          { icon: "camera-outline", label: "Scan a meal", route: "/scan" },
          { icon: "chart-timeline-variant", label: "Progress and bodyweight", route: "/progress" },
          { icon: "history", label: "Workout history", route: "/history" },
          { icon: "tools", label: "Plate, 1RM and warm-up tools", route: "/tools" },
          { icon: "trophy-outline", label: "Rank and lift standards", route: "/(tabs)/rank" },
          { icon: "bandage", label: "Rehab protocols", route: "/rehab" },
          { icon: "dumbbell", label: "Exercise library", route: "/library" },
        ].map((item, index) => (
          <View key={item.route}>
            {index > 0 ? <Divider /> : null}
            <Pressable onPress={() => router.push(item.route as never)} style={({ pressed }) => [styles.link, pressed && { opacity: 0.7 }]}>
              <MaterialCommunityIcons name={item.icon as never} size={17} color={palette.textDim} />
              <AppText variant="body" style={{ flex: 1, fontSize: 13 }}>
                {item.label}
              </AppText>
              <MaterialCommunityIcons name="chevron-right" size={18} color={palette.textMuted} />
            </Pressable>
          </View>
        ))}
      </Card>

      <SectionHeader title="Intelligence" eyebrow="On this phone" />
      <Card style={{ gap: 10 }}>
        <Row label="Meal scanning" value="ML Kit labels + bundled food table" />
        <Divider />
        <Row label="Plan building" value="On-device rules engine" />
        <Divider />
        <Row label="Cloud calls" value="None" />
        <AppText variant="caption" style={{ fontSize: 10.5 }}>
          Photos and descriptions are processed on the phone. No account, API key or subscription is used for the
          scanner or the coach.
        </AppText>
        <Button label="Scan a meal" variant="secondary" onPress={() => router.push("/scan")} />
      </Card>

      <SectionHeader title="Data" eyebrow="On this device" />
      <Card style={{ gap: 10 }}>
        <AppText variant="caption">
          Everything is stored locally: sessions, meals, water, supplements, routines and measurements. Export a JSON
          backup before changing phones. Loading the sample history replaces your sessions, meals, plans and rating
          snapshots with a six-week demo.
        </AppText>
        <Button label="Export JSON backup" variant="secondary" onPress={exportData} />
        <Button label="Load sample history" variant="secondary" onPress={() => seedDemo()} />
        <Button
          label="Reset app"
          variant="ghost"
          onPress={() =>
            Alert.alert("Reset everything?", "Profile, sessions, meals, plans and rehab state are deleted. This cannot be undone.", [
              { text: "Cancel", style: "cancel" },
              {
                text: "Reset",
                style: "destructive",
                onPress: () => {
                  resetAll();
                  router.replace("/onboarding");
                },
              },
            ])
          }
        />
      </Card>

      <SectionHeader title="About" eyebrow="Build" />
      <Card style={{ gap: 10 }}>
        <Row label="Version" value={Constants.expoConfig?.version ?? "1.1.0"} />
        <Divider />
        <Row label="Platform" value="Android" />
        <Divider />
        <Row label="Exercise data" value="free-exercise-db (Unlicense)" />
        <Divider />
        <Row label="Rating method" value="Liftoff-style 1–1000" />
        <Divider />
        <Row label="AI" value="On-device, no account" />
      </Card>
      <AppText variant="caption" style={{ fontSize: 10.5, lineHeight: 15 }}>
        Forge is a training tool, not medical advice. Rehab protocols are templates for common progressions; get persistent pain assessed by a clinician.
      </AppText>
    </Screen>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 1 }}>
      <AppText variant="label" style={{ fontSize: 8.5 }}>
        {label}
      </AppText>
      <AppText variant="metricSmall" style={{ fontSize: 16 }}>
        {value}
      </AppText>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
      <AppText variant="caption">{label}</AppText>
      <AppText variant="caption" color={palette.text} style={{ textAlign: "right", flex: 1 }}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,90,31,0.10)",
    borderWidth: 1,
    borderColor: "rgba(255,90,31,0.3)",
  },
  link: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 13 },
});
