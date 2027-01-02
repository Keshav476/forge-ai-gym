import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import type { MuscleKey, PlanDay } from "@shared/domain";

import { AppHeader } from "@/components/app-header";
import { DateStrip } from "@/components/date-strip";
import { GlanceTile } from "@/components/glance-tile";
import { WellnessCard } from "@/components/wellness-card";
import { AppText } from "@/components/ui/text";
import { Badge, Button, Card, Divider } from "@/components/ui/primitives";
import { Screen, SectionHeader } from "@/components/ui/screen";
import { palette, radius, tierColors } from "@/lib/design/tokens";
import { fatigueSummaryLine } from "@/lib/domain/fatigue";
import { MUSCLES } from "@/lib/domain/muscles";
import { todayKey } from "@/lib/domain/nutrition";
import { parseDateKey, planDayForDate, weekSchedule } from "@/lib/domain/schedule";
import { waterGoalMl } from "@/lib/domain/wellness";
import { useActivePlan, useAppStore } from "@/lib/store/useAppStore";
import {
  useDailyLog,
  useDayTotals,
  useFatigue,
  useStrength,
  useTargets,
  useWeeklyMuscleSets,
} from "@/lib/store/selectors";
import { formatRelative, sessionSets, sessionVolume } from "@/lib/utils/format";

export default function TodayScreen() {
  const router = useRouter();
  const profile = useAppStore((state) => state.profile);
  const sessions = useAppStore((state) => state.sessions);
  const weightLog = useAppStore((state) => state.weightLog);
  const startSession = useAppStore((state) => state.startSession);
  const addWater = useAppStore((state) => state.addWater);
  const [selected, setSelected] = useState(todayKey());
  const plan = useActivePlan();
  const strength = useStrength();
  const { readiness } = useFatigue();
  const targets = useTargets();
  const totals = useDayTotals(selected);
  const dailyLog = useDailyLog(selected);
  const weeklySets = useWeeklyMuscleSets(7);

  const today = todayKey();
  const selectedDate = parseDateKey(selected);
  const isToday = selected === today;
  const week = weekSchedule(plan, sessions, selectedDate);
  const item = week.find((entry) => entry.dateKey === selected) ?? null;
  const day = item?.day ?? null;
  const session = item?.session ?? null;
  const nextTraining = (() => {
    if (!plan) return null;
    for (let offset = 1; offset <= 14; offset += 1) {
      const date = new Date(selectedDate);
      date.setDate(date.getDate() + offset);
      const scheduled = planDayForDate(plan, date);
      if (scheduled) {
        return {
          day: scheduled,
          weekday: date.toLocaleDateString("en-GB", { weekday: "short" }),
        };
      }
    }
    return null;
  })();
  const lastSession = [...sessions].sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0))[0];
  const tier = tierColors[strength.tier] ?? tierColors.ember;
  const proteinLeft = targets ? Math.max(0, Math.round(targets.protein - totals.protein)) : 0;
  const topMuscles = readiness.top.slice(0, 3);
  const totalWeekSets = Object.values(weeklySets).reduce((sum, value) => sum + value, 0);
  const waterGoal = waterGoalMl(profile?.weightKg ?? 75);
  const firstName = profile?.name?.trim().split(/\s+/)[0] || "athlete";

  const weights = [...weightLog]
    .filter((entry) => Date.now() - entry.at <= 14 * 86400000)
    .sort((a, b) => a.at - b.at);
  const weightDelta = weights.length > 1 ? weights[weights.length - 1].kg - weights[0].kg : null;

  const selectedLabel = isToday
    ? "Today"
    : selectedDate.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
  const greeting = (() => {
    const hour = new Date().getHours();
    if (!isToday) return `Reviewing ${selectedDate.toLocaleDateString("en-GB", { weekday: "long" })}.`;
    if (hour < 12) return `Good morning, ${firstName}.`;
    if (hour < 18) return `Good afternoon, ${firstName}.`;
    return `Good evening, ${firstName}.`;
  })();

  const briefing = (() => {
    if (!profile) return "";
    const parts: string[] = [];
    if (!isToday) parts.push(`Showing your ${selectedLabel.toLowerCase()} diary.`);
    parts.push(fatigueSummaryLine(readiness));
    if (nextTraining?.day) parts.push(`Next up: ${nextTraining.day.label} on ${nextTraining.weekday}.`);
    if (proteinLeft > 0) parts.push(`${proteinLeft} g protein left.`);
    if (totalWeekSets > 0) parts.push(`${Math.round(totalWeekSets)} working sets in the last 7 days.`);
    return parts.join(" ");
  })();

  const start = (targetDay: PlanDay) => {
    startSession({
      planId: plan?.id ?? null,
      dayId: targetDay.id,
      title: targetDay.label,
      focus: targetDay.focus,
      exercises: targetDay.exercises.map((exercise) => ({ exerciseId: exercise.exerciseId })),
    });
    router.push("/session/active");
  };

  const openPlan = () => {
    if (plan) router.push(`/plan/${plan.id}`);
    else router.push("/plan/generate");
  };

  const statusLabel = session ? "Complete" : isToday && day ? "Scheduled" : day ? item?.status ?? "" : "Rest";
  const statusColor = session ? palette.mint : isToday && day ? palette.ember : palette.textMuted;

  return (
    <Screen glow>
      <AppHeader />

      <DateStrip selected={selected} onSelect={setSelected} />

      <View style={styles.greeting}>
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="label" color={palette.ember}>
            {selectedLabel}
          </AppText>
          <AppText variant="h1" style={{ fontSize: 32 }}>
            {greeting}
          </AppText>
        </View>
        <Pressable onPress={() => router.push("/(tabs)/body")} style={styles.readinessChip}>
          <View style={[styles.readinessDot, { backgroundColor: readiness.score >= 70 ? palette.mint : readiness.score >= 45 ? palette.amber : palette.red }]} />
          <View>
            <AppText variant="metricSmall" style={{ fontSize: 16 }}>
              {readiness.score}
            </AppText>
            <AppText variant="label" style={{ fontSize: 7.5 }}>
              {readiness.label}
            </AppText>
          </View>
        </Pressable>
      </View>

      <SectionHeader
        title="At a glance"
        eyebrow="Daily snapshot"
        action="Fuel log"
        onAction={() => router.push("/(tabs)/nutrition")}
      />
      <View style={styles.grid}>
        <GlanceTile
          label="Calories"
          value={`${Math.round(totals.kcal).toLocaleString()}`}
          target={targets ? `of ${targets.kcal.toLocaleString()} kcal` : "Set up targets"}
          color={palette.ember}
          icon="fire"
          progress={targets ? totals.kcal / targets.kcal : 0}
          onPress={() => router.push("/(tabs)/nutrition")}
        />
        <GlanceTile
          label="Protein"
          value={`${Math.round(totals.protein)} g`}
          target={targets ? `of ${Math.round(targets.protein)} g` : "Set up targets"}
          color={palette.mint}
          icon="food-drumstick-outline"
          progress={targets ? totals.protein / targets.protein : 0}
          onPress={() => router.push("/(tabs)/nutrition")}
        />
        <GlanceTile
          label="Water"
          value={`${(dailyLog.waterMl / 1000).toFixed(1)} L`}
          target={`of ${(waterGoal / 1000).toFixed(1)} L`}
          color={palette.blue}
          icon="water-outline"
          progress={dailyLog.waterMl / waterGoal}
          action="+250"
          onPress={() => addWater(selected, 250)}
        />
        <GlanceTile
          label="Carbs"
          value={`${Math.round(totals.carbs)} g`}
          target={targets ? `of ${Math.round(targets.carbs)} g` : "Set up targets"}
          color={palette.amber}
          icon="bread-slice-outline"
          progress={targets ? totals.carbs / targets.carbs : 0}
          onPress={() => router.push("/(tabs)/nutrition")}
        />
        <GlanceTile
          label="Fat"
          value={`${Math.round(totals.fat)} g`}
          target={targets ? `of ${Math.round(targets.fat)} g` : "Set up targets"}
          color={palette.red}
          icon="oil"
          progress={targets ? totals.fat / targets.fat : 0}
          onPress={() => router.push("/(tabs)/nutrition")}
        />
        <GlanceTile
          label="Weight"
          value={profile ? `${profile.weightKg.toFixed(1)} kg` : "—"}
          target={
            weightDelta == null
              ? "Tap to log"
              : `${weightDelta > 0 ? "+" : ""}${weightDelta.toFixed(1)} kg · 14d`
          }
          color={palette.violet}
          icon="scale-bathroom"
          onPress={() => router.push("/(tabs)/body")}
        />
      </View>

      <View style={styles.briefing}>
        <MaterialCommunityIcons name="radar" size={16} color={palette.mint} />
        <AppText variant="caption" style={{ flex: 1, color: palette.textDim }}>
          {briefing}
        </AppText>
      </View>

      <SectionHeader
        title="Training"
        eyebrow={selectedLabel}
        action="Week plan"
        onAction={() => router.push("/(tabs)/train")}
      />
      {plan ? (
        <Card style={styles.trainingCard} padded={false}>
          <LinearGradient
            colors={["rgba(255,90,31,0.17)", "rgba(255,90,31,0.015)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={{ padding: 16, gap: 12 }}>
            <View style={styles.trainingHeader}>
              <View style={{ flex: 1, gap: 3 }}>
                <AppText variant="label" color={palette.ember}>
                  {day ? day.label : "Recovery day"}
                </AppText>
                <AppText variant="h2">
                  {session ? "Session banked." : day ? day.focus : "Let the work settle."}
                </AppText>
              </View>
              <Badge
                label={statusLabel.toUpperCase()}
                color={statusColor}
                bg={`${statusColor}18`}
              />
            </View>

            {day ? (
              <AppText variant="body" numberOfLines={2}>
                {day.exercises.length} movements · ~{day.estimatedMinutes} min
                {session ? " · logged" : isToday ? " · ready when you are" : ""}
              </AppText>
            ) : (
              <AppText variant="body">
                {nextTraining?.day
                  ? `Next session is ${nextTraining.day.label} on ${nextTraining.weekday}. Sleep, walk, hydrate.`
                  : "No training scheduled in the next two weeks. Add a routine or generate a new block."}
              </AppText>
            )}

            {session ? (
              <View style={styles.sessionStats}>
                <MiniStat label="Volume" value={`${Math.round(sessionVolume(session)).toLocaleString()} kg`} />
                <MiniStat label="Working sets" value={`${sessionSets(session)}`} />
                <MiniStat label="Moves" value={`${session.entries.length}`} />
              </View>
            ) : null}

            <View style={styles.actionRow}>
              {day && isToday && !session ? (
                <Button label="Start session" onPress={() => start(day)} style={{ flex: 1 }} />
              ) : session ? (
                <Button
                  label="View session"
                  variant="secondary"
                  onPress={() => router.push(`/history/${session.id}`)}
                  style={{ flex: 1 }}
                />
              ) : null}
              <Button
                label={plan ? "Open plan" : "Build plan"}
                variant={day && isToday && !session ? "secondary" : "primary"}
                onPress={openPlan}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </Card>
      ) : (
        <Card accent style={{ gap: 12 }}>
          <AppText variant="label" color={palette.ember}>
            No active plan
          </AppText>
          <AppText variant="h2">Build your first block</AppText>
          <AppText variant="body">
            Six weeks of structured training, generated from your profile and the movement library.
          </AppText>
          <Button label="Generate a plan" onPress={() => router.push("/plan/generate")} />
        </Card>
      )}

      <SectionHeader
        title="Daily protocol"
        eyebrow="Hydration, caffeine, supplements"
        action="Fuel"
        onAction={() => router.push("/(tabs)/nutrition")}
      />
      <WellnessCard date={selected} />

      <SectionHeader
        title="Recovery"
        eyebrow="Muscle load"
        action="Body map"
        onAction={() => router.push("/(tabs)/body")}
      />
      <Card style={{ gap: 12 }}>
        {topMuscles.map((muscle) => (
          <View key={muscle.muscle} style={{ gap: 6 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <AppText variant="bodyStrong" style={{ fontSize: 13.5 }}>
                {MUSCLES[muscle.muscle as MuscleKey]?.label ?? muscle.muscle}
              </AppText>
              <AppText variant="label" color={palette.textDim}>
                {Math.round(muscle.fatigue)}% · {muscle.hoursToReady > 0 ? `${Math.round(muscle.hoursToReady)}h` : "ready"}
              </AppText>
            </View>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  {
                    width: `${Math.max(3, muscle.fatigue)}%`,
                    backgroundColor: muscle.fatigue > 70 ? palette.red : muscle.fatigue > 45 ? palette.amber : palette.mint,
                  },
                ]}
              />
            </View>
          </View>
        ))}
        <Divider />
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
          {readiness.ready.slice(0, 3).map((muscle) => (
            <View key={muscle.muscle} style={styles.readyChip}>
              <AppText variant="label" color={palette.mint} style={{ fontSize: 9 }}>
                {MUSCLES[muscle.muscle as MuscleKey]?.label} ready
              </AppText>
            </View>
          ))}
        </View>
      </Card>

      <SectionHeader
        title="Rank"
        eyebrow={`${strength.lifts.length} lifts scored`}
        action="Details"
        onAction={() => router.push("/(tabs)/rank")}
      />
      <Card style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
        <View style={[styles.tierPlate, { borderColor: tier.base, backgroundColor: tier.dim }]}>
          <AppText style={{ fontFamily: "BarlowCondensed_700Bold", fontSize: 30, color: tier.text }}>
            {strength.score > 0 ? strength.score : "—"}
          </AppText>
          <AppText variant="label" color={tier.base} style={{ fontSize: 8 }}>
            {strength.tier}
          </AppText>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="bodyStrong">
            {strength.provisional ? "Provisional rating" : `${strength.tier.toUpperCase()} · ${strength.score}/1000`}
          </AppText>
          <AppText variant="caption">
            {strength.provisional
              ? "Log three rankable lifts (squat, bench, deadlift…) to lock your rating."
              : strength.lifts[0]
                ? `Strongest lift: ${strength.lifts[0].exerciseName} · ${Math.round(strength.lifts[0].score)}`
                : "No lifts logged yet."}
          </AppText>
        </View>
      </Card>

      {lastSession ? (
        <>
          <SectionHeader title="Last session" eyebrow={formatRelative(lastSession.finishedAt)} action="History" onAction={() => router.push("/progress")} />
          <Pressable onPress={() => router.push(`/history/${lastSession.id}`)}>
            <Card style={{ gap: 10 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                <AppText variant="h3" style={{ flex: 1 }}>
                  {lastSession.title}
                </AppText>
                <AppText variant="label">{lastSession.focus}</AppText>
              </View>
              <View style={{ flexDirection: "row", gap: 18 }}>
                <MiniStat label="Volume" value={`${Math.round(sessionVolume(lastSession)).toLocaleString()} kg`} />
                <MiniStat label="Working sets" value={`${sessionSets(lastSession)}`} />
                <MiniStat label="Movements" value={`${lastSession.entries.length}`} />
              </View>
            </Card>
          </Pressable>
        </>
      ) : null}

      <SectionHeader title="Shortcuts" eyebrow="More in Forge" />
      <View style={styles.quickRow}>
        <QuickAction icon="tools" label="Lifting tools" onPress={() => router.push("/tools")} />
        <QuickAction icon="chart-timeline-variant" label="Progress" onPress={() => router.push("/progress")} />
        <QuickAction icon="medical-bag" label="Rehab" onPress={() => router.push("/rehab")} />
      </View>
    </Screen>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 1 }}>
      <AppText variant="label" style={{ fontSize: 8.5 }}>
        {label}
      </AppText>
      <AppText variant="metricSmall" style={{ fontSize: 14 }}>
        {value}
      </AppText>
    </View>
  );
}

function QuickAction({
  icon,
  label,
  onPress,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.quickAction, pressed && { opacity: 0.72 }]}
    >
      <MaterialCommunityIcons name={icon} size={19} color={palette.ember} />
      <AppText variant="label" style={{ fontSize: 8.5 }} numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  greeting: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 2 },
  readinessChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: palette.hairline,
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  readinessDot: { width: 8, height: 8, borderRadius: 4 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  briefing: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
    backgroundColor: "rgba(111,227,193,0.06)",
    borderLeftWidth: 2,
    borderLeftColor: palette.mint,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  trainingCard: { borderColor: "rgba(255,90,31,0.32)" },
  trainingHeader: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  sessionStats: { flexDirection: "row", gap: 18 },
  actionRow: { flexDirection: "row", gap: 8 },
  track: { height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.07)", overflow: "hidden" },
  fill: { height: "100%", borderRadius: 3 },
  readyChip: {
    borderWidth: 1,
    borderColor: "rgba(111,227,193,0.35)",
    backgroundColor: "rgba(111,227,193,0.08)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tierPlate: {
    width: 76,
    height: 76,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 0,
  },
  quickRow: { flexDirection: "row", gap: 8 },
  quickAction: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 14,
    paddingHorizontal: 6,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.hairline,
    backgroundColor: palette.surface,
  },
});
