import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import type { MuscleKey } from "@shared/domain";

import { AppHeader } from "@/components/app-header";
import { AppText } from "@/components/ui/text";
import { Button, Card, Divider } from "@/components/ui/primitives";
import { ProgressRing } from "@/components/ui/ring";
import { Screen, SectionHeader } from "@/components/ui/screen";
import { palette, radius, tierColors } from "@/lib/design/tokens";
import { fatigueSummaryLine } from "@/lib/domain/fatigue";
import { MUSCLES } from "@/lib/domain/muscles";
import { remaining, todayKey } from "@/lib/domain/nutrition";
import { nextPlanDay, useActivePlan, useAppStore } from "@/lib/store/useAppStore";
import { useDayTotals, useFatigue, useStrength, useTargets, useWeeklyMuscleSets } from "@/lib/store/selectors";
import { formatRelative, formatShortDate, sessionSets, sessionVolume } from "@/lib/utils/format";

export default function TodayScreen() {
  const router = useRouter();
  const profile = useAppStore((state) => state.profile);
  const sessions = useAppStore((state) => state.sessions);
  const startSession = useAppStore((state) => state.startSession);
  const plan = useActivePlan();
  const strength = useStrength();
  const { readiness, fatigue } = useFatigue();
  const targets = useTargets();
  const totals = useDayTotals(todayKey());
  const weeklySets = useWeeklyMuscleSets(7);
  const nextDay = nextPlanDay(plan, sessions);

  const tier = tierColors[strength.tier] ?? tierColors.ember;
  const nextTierScore = strength.lifts[0]?.nextScore ?? null;
  const lastSession = [...sessions].sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0))[0];
  const proteinLeft = targets ? Math.max(0, Math.round(targets.protein - totals.protein)) : 0;
  const topMuscles = readiness.top.slice(0, 3);
  const totalWeekSets = Object.values(weeklySets).reduce((sum, value) => sum + value, 0);

  const briefing = (() => {
    if (!profile) return "";
    if (sessions.length === 0) return "No history yet. Generate a plan, log your first session, and the rank engine starts measuring.";
    const parts = [fatigueSummaryLine(readiness)];
    if (nextDay) parts.push(`${nextDay.label} is queued.`);
    if (nextTierScore && strength.lifts[0]) {
      const gap = Math.max(0, nextTierScore - strength.lifts[0].score);
      parts.push(`${gap} rating points to the next tier on ${strength.lifts[0].exerciseName.toLowerCase()}.`);
    }
    if (proteinLeft > 0) parts.push(`${proteinLeft} g protein left today.`);
    return parts.join(" ");
  })();

  const start = () => {
    if (!nextDay) {
      router.push("/plan/generate");
      return;
    }
    startSession({
      planId: plan?.id ?? null,
      dayId: nextDay.id,
      title: nextDay.label,
      focus: nextDay.focus,
      exercises: nextDay.exercises.map((exercise) => ({ exerciseId: exercise.exerciseId })),
    });
    router.push("/session/active");
  };

  return (
    <Screen glow>
      <AppHeader />

      <View style={styles.heroRow}>
        <ProgressRing progress={readiness.score / 100} size={148} stroke={10} colors={[palette.ember, palette.amber]}>
          <AppText variant="metric" style={{ fontSize: 42 }}>
            {readiness.score}
          </AppText>
          <AppText variant="label">Readiness</AppText>
        </ProgressRing>
        <View style={{ flex: 1, gap: 8 }}>
          <AppText variant="label" color={palette.textMuted}>
            {formatShortDate()}
          </AppText>
          <AppText variant="h1" style={{ fontSize: 30 }}>
            {readiness.label === "Primed" ? "Green light." : readiness.label === "Ready" ? "Ready to work." : readiness.label === "Moderate" ? "Steady day." : "Manage the load."}
          </AppText>
          <View style={styles.statRow}>
            <MiniStat label="Systemic" value={`${readiness.systemic}%`} />
            <MiniStat label="Sets / 7d" value={`${Math.round(totalWeekSets)}`} />
            <MiniStat label="Streak" value={`${new Set(sessions.map((s) => new Date(s.startedAt).toDateString())).size}`} />
          </View>
        </View>
      </View>

      {nextDay ? (
        <Pressable onPress={() => router.push(`/plan/${plan?.id}`)}>
          <View style={styles.nextCard}>
            <LinearGradient
              colors={["rgba(255,90,31,0.16)", "rgba(255,90,31,0.02)"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={{ flex: 1, gap: 6 }}>
              <AppText variant="label" color={palette.ember}>
                Next session · {plan?.name}
              </AppText>
              <AppText variant="h2">{nextDay.label}</AppText>
              <AppText variant="body" numberOfLines={2}>
                {nextDay.focus} · {nextDay.exercises.length} movements · ~{nextDay.estimatedMinutes} min
              </AppText>
            </View>
            <Button label="Start" onPress={start} />
          </View>
        </Pressable>
      ) : (
        <Card accent style={{ gap: 12 }}>
          <AppText variant="label" color={palette.ember}>
            No active plan
          </AppText>
          <AppText variant="h2">Build your first block</AppText>
          <AppText variant="body">
            Six weeks of structured training, generated from your profile and the 897-movement library.
          </AppText>
          <Button label="Generate a plan" onPress={() => router.push("/plan/generate")} />
        </Card>
      )}

      <View style={styles.briefing}>
        <MaterialCommunityIcons name="radar" size={16} color={palette.mint} />
        <AppText variant="caption" style={{ flex: 1, color: palette.textDim }}>
          {briefing}
        </AppText>
      </View>

      <SectionHeader title="Fuel" eyebrow="Today" action="Open" onAction={() => router.push("/(tabs)/nutrition")} />
      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 18 }}>
          <ProgressRing
            progress={targets ? totals.kcal / targets.kcal : 0}
            size={92}
            stroke={8}
            colors={[palette.ember, palette.amber]}
          >
            <AppText variant="metricSmall" style={{ fontSize: 18 }}>
              {Math.round(totals.kcal)}
            </AppText>
            <AppText variant="label" style={{ fontSize: 8 }}>
              kcal
            </AppText>
          </ProgressRing>
          <View style={{ flex: 1, gap: 9 }}>
            <MacroBar label="Protein" value={totals.protein} target={targets?.protein ?? 0} color={palette.ember} />
            <MacroBar label="Carbs" value={totals.carbs} target={targets?.carbs ?? 0} color={palette.amber} />
            <MacroBar label="Fat" value={totals.fat} target={targets?.fat ?? 0} color={palette.mint} />
          </View>
        </View>
        <Divider />
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <AppText variant="caption">
            {targets ? `${Math.max(0, targets.kcal - Math.round(totals.kcal))} kcal left` : "Set a profile"}
          </AppText>
          <AppText variant="caption">{targets ? `${proteinLeft} g protein left` : ""}</AppText>
        </View>
      </Card>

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
              <View style={[styles.fill, { width: `${Math.max(3, muscle.fatigue)}%`, backgroundColor: muscle.fatigue > 70 ? palette.red : muscle.fatigue > 45 ? palette.amber : palette.mint }]} />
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

      <SectionHeader title="Rank" eyebrow={`${strength.lifts.length} lifts scored`} action="Details" onAction={() => router.push("/(tabs)/rank")} />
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
          <SectionHeader title="Last session" eyebrow={formatRelative(lastSession.finishedAt)} />
          <Card style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <AppText variant="h3">{lastSession.title}</AppText>
              <AppText variant="label">{lastSession.focus}</AppText>
            </View>
            <View style={{ flexDirection: "row", gap: 18 }}>
              <MiniStat label="Volume" value={`${Math.round(sessionVolume(lastSession)).toLocaleString()} kg`} />
              <MiniStat label="Working sets" value={`${sessionSets(lastSession)}`} />
              <MiniStat label="Movements" value={`${lastSession.entries.length}`} />
            </View>
          </Card>
        </>
      ) : null}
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

function MacroBar({ label, value, target, color }: { label: string; value: number; target: number; color: string }) {
  const ratio = target > 0 ? Math.min(1, value / target) : 0;
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <AppText variant="label" style={{ fontSize: 9 }}>
          {label}
        </AppText>
        <AppText variant="label" color={palette.textDim} style={{ fontSize: 9 }}>
          {Math.round(value)} / {Math.round(target)} g
        </AppText>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.max(2, ratio * 100)}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heroRow: { flexDirection: "row", alignItems: "center", gap: 18, paddingTop: 4 },
  statRow: { flexDirection: "row", gap: 16, marginTop: 2 },
  nextCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: "rgba(255,90,31,0.35)",
    backgroundColor: palette.surface,
    padding: 16,
    overflow: "hidden",
  },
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
});
