import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { Exercise, PlanExercise, SessionLog, SetEntry } from "@shared/domain";

import { AppText } from "@/components/ui/text";
import { Button, Card, Divider } from "@/components/ui/primitives";
import { Sheet, Stepper } from "@/components/ui/sheet";
import { palette, radius } from "@/lib/design/tokens";
import { EXERCISE_INDEX, getExercise } from "@/lib/data/exercises";
import { computeStrength, estimate1RM } from "@/lib/domain/rank";
import { schemeFor } from "@/lib/domain/plan";
import { useAppStore } from "@/lib/store/useAppStore";
import { useStrength } from "@/lib/store/selectors";
import { formatRelative, formatWeight, fromDisplayWeight, toDisplayWeight } from "@/lib/utils/format";

const bodyweightLifts = new Set(["pullup", "dip", "pushup"]);

export default function SessionScreen() {
  const router = useRouter();
  const profile = useAppStore((state) => state.profile);
  const session = useAppStore((state) => state.activeSession);
  const sessions = useAppStore((state) => state.sessions);
  const plans = useAppStore((state) => state.plans);
  const logSet = useAppStore((state) => state.logSet);
  const deleteSet = useAppStore((state) => state.deleteSet);
  const removeExercise = useAppStore((state) => state.removeExercise);
  const finishSession = useAppStore((state) => state.finishSession);
  const discardSession = useAppStore((state) => state.discardSession);
  const addExercise = useAppStore((state) => state.addExercise);
  const strength = useStrength();

  const [now, setNow] = useState(Date.now());
  const [rest, setRest] = useState<{ endsAt: number; total: number } | null>(null);
  const [target, setTarget] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [summary, setSummary] = useState<{
    session: SessionLog;
    volume: number;
    sets: number;
    prs: string[];
    scoreBefore: number;
    scoreAfter: number;
  } | null>(null);
  const [discardOpen, setDiscardOpen] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const planDay = useMemo(() => {
    if (!session?.planId || !session.dayId) return null;
    const plan = plans.find((item) => item.id === session.planId);
    return plan?.days.find((day) => day.id === session.dayId) ?? null;
  }, [plans, session?.planId, session?.dayId]);

  const prescription = (exerciseId: string): PlanExercise | null =>
    planDay?.exercises.find((item) => item.exerciseId === exerciseId) ?? null;

  const defaultRest = profile ? schemeFor(profile.goal, profile.experience).restSec : 90;

  if (!session) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.emptyWrap}>
          <AppText variant="h2">No active session</AppText>
          <AppText variant="body" align="center">
            Start a session from Today, a plan day, or the library.
          </AppText>
          <Button label="Back to Today" onPress={() => router.replace("/(tabs)")} />
        </View>
      </SafeAreaView>
    );
  }

  const elapsed = Math.floor((now - session.startedAt) / 1000);
  const clock = `${Math.floor(elapsed / 60)
    .toString()
    .padStart(2, "0")}:${(elapsed % 60).toString().padStart(2, "0")}`;
  const restLeft = rest ? Math.max(0, Math.ceil((rest.endsAt - now) / 1000)) : 0;

  const totalVolume = session.entries.reduce(
    (sum, entry) => sum + entry.sets.reduce((s, set) => s + (set.bodyweight ? 0 : set.weightKg) * set.reps, 0),
    0,
  );
  const totalSets = session.entries.reduce((sum, entry) => sum + entry.sets.length, 0);

  const openSheet = (exerciseId: string) => {
    setTarget(exerciseId);
    setSheetOpen(true);
  };

  const previousBest = (exerciseId: string): number => {
    let best = 0;
    for (const past of sessions) {
      for (const entry of past.entries) {
        if (entry.exerciseId !== exerciseId) continue;
        for (const set of entry.sets) {
          const exercise = EXERCISE_INDEX[exerciseId];
          const base = exercise && bodyweightLifts.has(exercise.rankLift ?? "") ? (profile?.weightKg ?? 0) : 0;
          const total = set.bodyweight ? base + set.weightKg : set.weightKg;
          best = Math.max(best, estimate1RM(total, set.reps));
        }
      }
    }
    return best;
  };

  const finish = () => {
    const scoreBefore = strength.score;
    const finished = finishSession();
    if (!finished) return;
    const prs: string[] = [];
    for (const entry of finished.entries) {
      const exercise = getExercise(entry.exerciseId);
      const best = previousBest(entry.exerciseId);
      const bestNow = Math.max(
        ...entry.sets.map((set) => {
          const base = exercise && bodyweightLifts.has(exercise.rankLift ?? "") ? (profile?.weightKg ?? 0) : 0;
          return estimate1RM(set.bodyweight ? base + set.weightKg : set.weightKg, set.reps);
        }),
      );
      if (best > 0 && bestNow > best) prs.push(exercise?.name ?? entry.exerciseId);
    }
    const state = useAppStore.getState();
    const after = state.profile ? computeStrength(state.sessions, state.profile, EXERCISE_INDEX).score : scoreBefore;
    setSummary({
      session: finished,
      volume: finished.entries.reduce(
        (sum, entry) => sum + entry.sets.reduce((s, set) => s + (set.bodyweight ? 0 : set.weightKg) * set.reps, 0),
        0,
      ),
      sets: finished.entries.reduce((sum, entry) => sum + entry.sets.length, 0),
      prs,
      scoreBefore,
      scoreAfter: after,
    });
  };

  return (
    <SafeAreaView style={styles.root} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={() => setDiscardOpen(true)} hitSlop={8} style={styles.iconBtn}>
          <MaterialCommunityIcons name="close" size={22} color={palette.textDim} />
        </Pressable>
        <View style={{ flex: 1, alignItems: "center" }}>
          <AppText variant="label" numberOfLines={1} style={{ textAlign: "center" }}>
            {session.title}
          </AppText>
          <AppText variant="metricSmall" style={{ fontSize: 18 }}>
            {clock}
          </AppText>
        </View>
        <Button label="Finish" size="sm" onPress={finish} />
      </View>

      {rest ? (
        <Pressable onPress={() => setRest(null)} style={styles.restBar}>
          <MaterialCommunityIcons name="timer-outline" size={16} color={palette.ember} />
          <AppText variant="label" color={palette.ember}>
            Rest {Math.floor(restLeft / 60)}:{`${restLeft % 60}`.padStart(2, "0")} · tap to skip
          </AppText>
          <View style={styles.restTrack}>
            <View style={[styles.restFill, { width: `${rest.total ? (restLeft / rest.total) * 100 : 0}%` }]} />
          </View>
        </Pressable>
      ) : null}

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: "row", gap: 16 }}>
          <Stat label="Volume" value={`${Math.round(totalVolume).toLocaleString()} kg`} />
          <Stat label="Sets" value={`${totalSets}`} />
          <Stat label="Exercises" value={`${session.entries.length}`} />
        </View>

        {session.entries.length === 0 ? (
          <Card style={{ gap: 10, alignItems: "center", paddingVertical: 26 }}>
            <MaterialCommunityIcons name="dumbbell" size={26} color={palette.textMuted} />
            <AppText variant="h3">Empty session</AppText>
            <AppText variant="caption" align="center">
              Add a movement from the library to start logging.
            </AppText>
            <Button label="Browse library" variant="secondary" onPress={() => router.push("/library")} />
          </Card>
        ) : null}

        {session.entries.map((entry) => {
          const exercise = getExercise(entry.exerciseId);
          const rx = prescription(entry.exerciseId);
          const isBodyweight = exercise?.rankLift ? bodyweightLifts.has(exercise.rankLift) : exercise?.equipment === "bodyweight";
          const best = previousBest(entry.exerciseId);
          return (
            <Card key={entry.exerciseId} padded={false} style={{ overflow: "hidden" }}>
              <View style={styles.exerciseHeader}>
                {exercise?.image ? (
                  <Image source={{ uri: exercise.image }} style={styles.thumb} contentFit="cover" transition={150} />
                ) : (
                  <View style={[styles.thumb, { alignItems: "center", justifyContent: "center" }]}>
                    <MaterialCommunityIcons name="dumbbell" size={16} color={palette.textMuted} />
                  </View>
                )}
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="bodyStrong" numberOfLines={1}>
                    {exercise?.name ?? entry.exerciseId}
                  </AppText>
                  <AppText variant="caption">
                    {rx ? `${rx.sets} × ${rx.reps} @ RPE ${rx.rpe} · ${rx.restSec}s rest` : "Open sets"}
                    {isBodyweight ? " · bodyweight" : ""}
                  </AppText>
                </View>
                <Pressable onPress={() => removeExercise(entry.exerciseId)} hitSlop={8}>
                  <MaterialCommunityIcons name="minus-circle-outline" size={18} color={palette.textMuted} />
                </Pressable>
              </View>

              {entry.sets.length > 0 ? (
                <View style={styles.tableHead}>
                  <AppText variant="label" style={{ width: 26 }}>
                    Set
                  </AppText>
                  <AppText variant="label" style={{ flex: 1 }}>
                    Load
                  </AppText>
                  <AppText variant="label" style={{ width: 54 }}>
                    Reps
                  </AppText>
                  <AppText variant="label" style={{ width: 44 }}>
                    RPE
                  </AppText>
                  <View style={{ width: 24 }} />
                </View>
              ) : null}

              {entry.sets.map((set, index) => {
                const base = isBodyweight ? (profile?.weightKg ?? 0) : 0;
                const e1rm = estimate1RM(set.bodyweight ? base + set.weightKg : set.weightKg, set.reps);
                const isPr = best > 0 && e1rm > best;
                return (
                  <View key={set.id} style={styles.setRow}>
                    <AppText variant="metricSmall" style={{ width: 26, color: palette.textMuted }}>
                      {index + 1}
                    </AppText>
                    <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <AppText variant="metricSmall">
                        {set.bodyweight ? (set.weightKg > 0 ? `BW + ${formatWeight(set.weightKg, profile?.unitSystem ?? "metric")}` : "BW") : formatWeight(set.weightKg, profile?.unitSystem ?? "metric")}
                      </AppText>
                      {isPr ? (
                        <View style={styles.prBadge}>
                          <AppText variant="label" color={palette.black} style={{ fontSize: 7.5 }}>
                            PR
                          </AppText>
                        </View>
                      ) : null}
                    </View>
                    <AppText variant="metricSmall" style={{ width: 54 }}>
                      {set.reps}
                    </AppText>
                    <AppText variant="metricSmall" style={{ width: 44, color: palette.textDim }}>
                      {set.rpe ?? "—"}
                    </AppText>
                    <Pressable onPress={() => deleteSet(entry.exerciseId, set.id)} hitSlop={6} style={{ width: 24 }}>
                      <MaterialCommunityIcons name="close" size={14} color={palette.textMuted} />
                    </Pressable>
                  </View>
                );
              })}

              <Pressable onPress={() => openSheet(entry.exerciseId)} style={({ pressed }) => [styles.addSet, pressed && { opacity: 0.6 }]}>
                <MaterialCommunityIcons name="plus" size={16} color={palette.ember} />
                <AppText variant="label" color={palette.ember}>
                  Add set
                </AppText>
              </Pressable>
            </Card>
          );
        })}

        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button label="Add movement" variant="secondary" onPress={() => router.push("/library?add=1")} style={{ flex: 1 }} />
          <Button label="Finish session" onPress={finish} style={{ flex: 1 }} />
        </View>
      </ScrollView>

      <SetSheet
        visible={sheetOpen && !!target}
        exerciseId={target}
        session={session}
        unitSystem={profile?.unitSystem ?? "metric"}
        bodyweightKg={profile?.weightKg ?? 0}
        onClose={() => setSheetOpen(false)}
        onLog={(values) => {
          if (!target) return;
          logSet(target, values);
          setSheetOpen(false);
          const rx = prescription(target);
          const seconds = rx?.restSec ?? defaultRest;
          setRest({ endsAt: Date.now() + seconds * 1000, total: seconds });
        }}
      />

      <Sheet visible={!!summary} onClose={() => router.replace("/(tabs)")} title="Session complete" subtitle={summary ? `${summary.session.title} · ${summary.sets} working sets` : undefined}>
        {summary ? (
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: "row", gap: 18 }}>
              <Stat label="Volume" value={`${Math.round(summary.volume).toLocaleString()} kg`} />
              <Stat label="Sets" value={`${summary.sets}`} />
              <Stat label="Rating" value={`${summary.scoreBefore} → ${summary.scoreAfter}`} />
            </View>
            {summary.prs.length > 0 ? (
              <Card style={{ gap: 6 }}>
                <AppText variant="label" color={palette.ember}>
                  Personal records
                </AppText>
                {summary.prs.map((pr) => (
                  <AppText key={pr} variant="bodyStrong" style={{ fontSize: 13 }}>
                    {pr}
                  </AppText>
                ))}
              </Card>
            ) : (
              <AppText variant="caption">No PRs this session. Volume still counts toward the block.</AppText>
            )}
            <AppText variant="caption">
              Fatigue has been added to the muscles you trained. The body map updates now.
            </AppText>
            <Button label="Back to Today" onPress={() => router.replace("/(tabs)")} />
          </View>
        ) : null}
      </Sheet>

      <Sheet visible={discardOpen} onClose={() => setDiscardOpen(false)} title="Discard session?" subtitle="Logged sets in this session will be lost.">
        <View style={{ gap: 10 }}>
          <Button
            label="Discard"
            variant="danger"
            onPress={() => {
              discardSession();
              setDiscardOpen(false);
              router.replace("/(tabs)");
            }}
          />
          <Button label="Keep training" variant="secondary" onPress={() => setDiscardOpen(false)} />
        </View>
      </Sheet>
    </SafeAreaView>
  );
}

function SetSheet({
  visible,
  exerciseId,
  session,
  unitSystem,
  bodyweightKg,
  onClose,
  onLog,
}: {
  visible: boolean;
  exerciseId: string | null;
  session: SessionLog;
  unitSystem: "metric" | "imperial";
  bodyweightKg: number;
  onClose: () => void;
  onLog: (values: { weightKg: number; reps: number; rpe: number | null; bodyweight: boolean }) => void;
}) {
  const exercise: Exercise | undefined = exerciseId ? getExercise(exerciseId) : undefined;
  const isBodyweight = exercise?.rankLift ? bodyweightLifts.has(exercise.rankLift) : exercise?.equipment === "bodyweight";
  const previous = exerciseId
    ? [...session.entries.find((entry) => entry.exerciseId === exerciseId)?.sets ?? []].slice(-1)[0]
    : undefined;

  const [weight, setWeight] = useState(0);
  const [reps, setReps] = useState(8);
  const [rpe, setRpe] = useState(8);

  useEffect(() => {
    if (!visible) return;
    setWeight(previous ? Number(toDisplayWeight(previous.weightKg, unitSystem).toFixed(1)) : isBodyweight ? 0 : 20);
    setReps(previous?.reps ?? 8);
    setRpe(previous?.rpe ?? 8);
  }, [visible, previous?.id, isBodyweight, unitSystem]);

  return (
    <Sheet visible={visible} onClose={onClose} title={exercise?.name ?? "Log set"} subtitle={isBodyweight ? "Enter added weight only (0 for bodyweight)" : "Load in working weight"}>
      <View style={{ gap: 10 }}>
        <Stepper
          label={isBodyweight ? "Added load" : "Load"}
          value={weight}
          onChange={setWeight}
          step={unitSystem === "imperial" ? 5 : 2.5}
          min={0}
          max={600}
          unit={unitSystem === "imperial" ? "lb" : "kg"}
          precision={1}
        />
        <Stepper label="Reps" value={reps} onChange={setReps} step={1} min={1} max={60} />
        <Stepper label="RPE" value={rpe} onChange={setRpe} step={0.5} min={5} max={10} precision={1} />
        {isBodyweight && bodyweightKg > 0 ? (
          <AppText variant="caption">
            Bodyweight {formatWeight(bodyweightKg, unitSystem)} is included in the rank calculation.
          </AppText>
        ) : null}
        <Button
          label="Log set"
          size="lg"
          onPress={() =>
            onLog({
              weightKg: Math.max(0, fromDisplayWeight(weight, unitSystem)),
              reps,
              rpe,
              bodyweight: isBodyweight,
            })
          }
        />
      </View>
    </Sheet>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 1 }}>
      <AppText variant="label" style={{ fontSize: 8.5 }}>
        {label}
      </AppText>
      <AppText variant="metricSmall">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: palette.hairline,
  },
  iconBtn: { width: 34, height: 34, alignItems: "center", justifyContent: "center" },
  scroll: { padding: 16, gap: 12, paddingBottom: 60 },
  restBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "rgba(255,90,31,0.08)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,90,31,0.2)",
  },
  restTrack: { flex: 1, height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.1)", overflow: "hidden" },
  restFill: { height: "100%", backgroundColor: palette.ember },
  exerciseHeader: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12 },
  thumb: { width: 42, height: 42, borderRadius: 8, backgroundColor: palette.elevated },
  tableHead: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: palette.hairline,
    backgroundColor: "rgba(255,255,255,0.02)",
  },
  setRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.04)",
  },
  prBadge: { backgroundColor: palette.ember, borderRadius: 3, paddingHorizontal: 4, paddingVertical: 1 },
  addSet: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 12 },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
});
