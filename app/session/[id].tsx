import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { Exercise, PlanExercise, SessionLog, SetType } from "@shared/domain";

import { AppText } from "@/components/ui/text";
import { Button, Card, Divider } from "@/components/ui/primitives";
import { Field } from "@/components/ui/form";
import { Sheet, Stepper } from "@/components/ui/sheet";
import { palette, radius } from "@/lib/design/tokens";
import { EXERCISE_INDEX, getExercise } from "@/lib/data/exercises";
import { computeStrength, estimate1RM } from "@/lib/domain/rank";
import { schemeFor } from "@/lib/domain/plan";
import {
  KG_PLATES,
  LB_PLATES,
  SET_TYPE_LABEL,
  SET_TYPE_SHORT,
  plateBreakdown,
  plateLabel,
  rirFromRpe,
  warmupSets,
} from "@/lib/domain/lifting";
import { cancelRestNotification, scheduleRestNotification } from "@/lib/notifications";
import { useAppStore } from "@/lib/store/useAppStore";
import { useStrength } from "@/lib/store/selectors";
import {
  formatRelative,
  formatShortDate,
  formatWeight,
  fromDisplayWeight,
  sessionSets,
  sessionVolume,
  toDisplayWeight,
} from "@/lib/utils/format";

const bodyweightLifts = new Set(["pullup", "dip", "pushup"]);

const TYPE_COLOR: Record<SetType, string> = {
  warmup: palette.blue,
  working: palette.textDim,
  failure: palette.red,
  drop: palette.amber,
};

const haptic = (kind: "light" | "success") => {
  try {
    if (kind === "success") {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  } catch {
    // Haptics are optional; the web build has no motor.
  }
};

type SessionSummaryData = {
  session: SessionLog;
  volume: number;
  sets: number;
  prs: string[];
  scoreBefore: number;
  scoreAfter: number;
};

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
  const setSessionNotes = useAppStore((state) => state.setSessionNotes);
  const setEntryNote = useAppStore((state) => state.setEntryNote);
  const toggleSuperset = useAppStore((state) => state.toggleSuperset);
  const saveRoutine = useAppStore((state) => state.saveRoutine);
  const strength = useStrength();

  const [now, setNow] = useState(Date.now());
  const [rest, setRest] = useState<{ endsAt: number; total: number } | null>(null);
  const [target, setTarget] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [noteTarget, setNoteTarget] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [summary, setSummary] = useState<SessionSummaryData | null>(null);
  const [discardOpen, setDiscardOpen] = useState(false);
  const restDone = useRef(false);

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
  const restLeft = rest ? Math.max(0, Math.ceil((rest.endsAt - now) / 1000)) : 0;

  useEffect(() => {
    if (rest && restLeft === 0 && !restDone.current) {
      restDone.current = true;
      haptic("success");
    }
    if (!rest) restDone.current = false;
  }, [rest, restLeft]);

  if (!session) {
    if (summary) {
      return <SessionSummary summary={summary} onDone={() => router.replace("/(tabs)")} />;
    }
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

  const totalVolume = sessionVolume(session);
  const totalSets = sessionSets(session);

  const startRest = (seconds: number) => {
    const total = Math.max(5, Math.round(seconds));
    setRest({ endsAt: Date.now() + total * 1000, total });
    void scheduleRestNotification(total);
  };

  const adjustRest = (delta: number) => {
    if (!rest) return;
    const left = Math.max(5, Math.ceil((rest.endsAt - Date.now()) / 1000) + delta);
    setRest({ endsAt: Date.now() + left * 1000, total: Math.max(rest.total, left) });
    void scheduleRestNotification(left);
    haptic("light");
  };

  const skipRest = () => {
    setRest(null);
    void cancelRestNotification();
  };

  const openSheet = (exerciseId: string) => {
    setTarget(exerciseId);
    setSheetOpen(true);
  };

  const openNote = (entry: { exerciseId: string; note?: string }) => {
    setNoteTarget(entry.exerciseId);
    setNoteDraft(entry.note ?? "");
    setSheetOpen(false);
  };

  const previousBest = (exerciseId: string): number => {
    let best = 0;
    for (const past of sessions) {
      for (const entry of past.entries) {
        if (entry.exerciseId !== exerciseId) continue;
        for (const set of entry.sets) {
          if (set.type === "warmup") continue;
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
      const workingSets = entry.sets.filter((set) => set.type !== "warmup");
      if (workingSets.length === 0) continue;
      const bestNow = Math.max(
        ...workingSets.map((set) => {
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
      volume: sessionVolume(finished),
      sets: sessionSets(finished),
      prs,
      scoreBefore,
      scoreAfter: after,
    });
    setRest(null);
    void cancelRestNotification();
    haptic("success");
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
        <View style={styles.restBar}>
          <MaterialCommunityIcons name="timer-outline" size={16} color={palette.ember} />
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label" color={palette.ember}>
              {restLeft > 0
                ? `Rest ${Math.floor(restLeft / 60)}:${`${restLeft % 60}`.padStart(2, "0")}`
                : "Rest complete · next set"}
            </AppText>
            <View style={styles.restTrack}>
              <View style={[styles.restFill, { width: `${rest.total ? (restLeft / rest.total) * 100 : 0}%` }]} />
            </View>
          </View>
          <Pressable onPress={() => adjustRest(-15)} style={styles.restBtn}>
            <AppText variant="label" style={{ fontSize: 8 }}>
              −15
            </AppText>
          </Pressable>
          <Pressable onPress={() => adjustRest(15)} style={styles.restBtn}>
            <AppText variant="label" style={{ fontSize: 8 }}>
              +15
            </AppText>
          </Pressable>
          <Pressable onPress={skipRest} style={styles.restBtn}>
            <AppText variant="label" color={palette.ember} style={{ fontSize: 8 }}>
              Skip
            </AppText>
          </Pressable>
        </View>
      ) : null}

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: "row", gap: 16 }}>
          <Stat label="Volume" value={`${Math.round(totalVolume).toLocaleString()} kg`} />
          <Stat label="Working sets" value={`${totalSets}`} />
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

        {session.entries.map((entry, entryIndex) => {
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
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <AppText variant="bodyStrong" numberOfLines={1} style={{ flexShrink: 1 }}>
                      {exercise?.name ?? entry.exerciseId}
                    </AppText>
                    {entry.supersetId ? (
                      <View style={styles.ssBadge}>
                        <AppText variant="label" color={palette.mint} style={{ fontSize: 7 }}>
                          SS
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                  <AppText variant="caption">
                    {rx ? `${rx.sets} × ${rx.reps} @ RPE ${rx.rpe} · ${rx.restSec}s rest` : "Open sets"}
                    {isBodyweight ? " · bodyweight" : ""}
                  </AppText>
                  {entry.note ? (
                    <AppText variant="caption" color={palette.amber} numberOfLines={2} style={{ fontSize: 9.5 }}>
                      {entry.note}
                    </AppText>
                  ) : null}
                </View>
                <Pressable onPress={() => openNote(entry)} hitSlop={6} style={styles.miniIcon}>
                  <MaterialCommunityIcons
                    name={entry.note ? "note-text" : "note-text-outline"}
                    size={15}
                    color={entry.note ? palette.amber : palette.textMuted}
                  />
                </Pressable>
                <Pressable
                  onPress={() => toggleSuperset(entry.exerciseId)}
                  hitSlop={6}
                  style={styles.miniIcon}
                  disabled={entryIndex === session.entries.length - 1}
                >
                  <MaterialCommunityIcons
                    name={entry.supersetId ? "link-variant" : "link-variant-off"}
                    size={15}
                    color={entry.supersetId ? palette.mint : palette.textMuted}
                  />
                </Pressable>
                <Pressable onPress={() => removeExercise(entry.exerciseId)} hitSlop={6} style={styles.miniIcon}>
                  <MaterialCommunityIcons name="minus-circle-outline" size={16} color={palette.textMuted} />
                </Pressable>
              </View>

              {entry.sets.length > 0 ? (
                <View style={styles.tableHead}>
                  <AppText variant="label" style={{ width: 42 }}>
                    Set
                  </AppText>
                  <AppText variant="label" style={{ flex: 1 }}>
                    Load
                  </AppText>
                  <AppText variant="label" style={{ width: 42 }}>
                    Reps
                  </AppText>
                  <AppText variant="label" style={{ width: 54 }}>
                    RPE / RIR
                  </AppText>
                  <View style={{ width: 22 }} />
                </View>
              ) : null}

              {entry.sets.map((set, index) => {
                const base = isBodyweight ? (profile?.weightKg ?? 0) : 0;
                const e1rm = estimate1RM(set.bodyweight ? base + set.weightKg : set.weightKg, set.reps);
                const isPr = set.type !== "warmup" && best > 0 && e1rm > best;
                const type = set.type ?? "working";
                return (
                  <View key={set.id} style={[styles.setRow, type === "warmup" && { opacity: 0.7 }]}>
                    <View style={{ width: 42, flexDirection: "row", alignItems: "center", gap: 4 }}>
                      <AppText variant="metricSmall" style={{ fontSize: 12, color: palette.textMuted }}>
                        {index + 1}
                      </AppText>
                      <View style={[styles.typeBadge, { borderColor: `${TYPE_COLOR[type]}77`, backgroundColor: `${TYPE_COLOR[type]}14` }]}>
                        <AppText variant="label" color={TYPE_COLOR[type]} style={{ fontSize: 7 }}>
                          {SET_TYPE_SHORT[type]}
                        </AppText>
                      </View>
                    </View>
                    <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 5 }}>
                      <AppText variant="metricSmall" style={{ fontSize: 13 }}>
                        {set.bodyweight
                          ? set.weightKg > 0
                            ? `BW + ${formatWeight(set.weightKg, profile?.unitSystem ?? "metric")}`
                            : "BW"
                          : formatWeight(set.weightKg, profile?.unitSystem ?? "metric")}
                      </AppText>
                      {isPr ? (
                        <View style={styles.prBadge}>
                          <AppText variant="label" color={palette.black} style={{ fontSize: 7 }}>
                            PR
                          </AppText>
                        </View>
                      ) : null}
                    </View>
                    <AppText variant="metricSmall" style={{ width: 42, fontSize: 13 }}>
                      {set.reps}
                    </AppText>
                    <View style={{ width: 54, gap: 0 }}>
                      <AppText variant="metricSmall" style={{ fontSize: 12, color: palette.textDim }}>
                        {set.rpe ?? "—"}
                      </AppText>
                      <AppText variant="caption" style={{ fontSize: 7.5 }}>
                        {set.rir != null ? `${set.rir} RIR` : "—"}
                      </AppText>
                    </View>
                    <Pressable onPress={() => deleteSet(entry.exerciseId, set.id)} hitSlop={6} style={{ width: 22 }}>
                      <MaterialCommunityIcons name="close" size={13} color={palette.textMuted} />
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

        <Card style={{ gap: 8 }}>
          <Field
            label="Session notes"
            value={session.notes}
            onChangeText={setSessionNotes}
            placeholder="Sleep, pain, cues, anything to remember next time…"
            multiline
            maxLength={800}
          />
        </Card>

        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button label="Add movement" variant="secondary" onPress={() => router.push("/library?add=1")} style={{ flex: 1 }} />
          <Button label="Finish session" onPress={finish} style={{ flex: 1 }} />
        </View>
      </ScrollView>

      <SetSheet
        visible={sheetOpen && !!target}
        exerciseId={target}
        session={session}
        sessions={sessions}
        unitSystem={profile?.unitSystem ?? "metric"}
        bodyweightKg={profile?.weightKg ?? 0}
        onClose={() => setSheetOpen(false)}
        onLog={(values) => {
          if (!target) return;
          logSet(target, values);
          setSheetOpen(false);
          haptic("light");
          const rx = prescription(target);
          const seconds = rx?.restSec ?? defaultRest;
          startRest(seconds);
        }}
      />

      <Sheet
        visible={!!noteTarget}
        onClose={() => setNoteTarget(null)}
        title="Exercise note"
        subtitle={noteTarget ? getExercise(noteTarget)?.name : undefined}
      >
        <Field
          label="Note"
          value={noteDraft}
          onChangeText={setNoteDraft}
          placeholder="Seat height, cue, niggle…"
          multiline
          maxLength={300}
        />
        <Button
          label="Save note"
          onPress={() => {
            if (noteTarget) setEntryNote(noteTarget, noteDraft);
            setNoteTarget(null);
          }}
        />
      </Sheet>

      <Sheet visible={discardOpen} onClose={() => setDiscardOpen(false)} title="Discard session?" subtitle="Logged sets in this session will be lost.">
        <View style={{ gap: 10 }}>
          <Button
            label="Discard"
            variant="danger"
            onPress={() => {
              discardSession();
              setDiscardOpen(false);
              setRest(null);
              void cancelRestNotification();
              router.replace("/(tabs)");
            }}
          />
          <Button label="Keep training" variant="secondary" onPress={() => setDiscardOpen(false)} />
        </View>
      </Sheet>
    </SafeAreaView>
  );
}

type LoggedSet = {
  weightKg: number;
  reps: number;
  rpe: number | null;
  bodyweight: boolean;
  type: SetType;
  rir: number | null;
  note?: string;
};

function SessionSummary({ summary, onDone }: { summary: SessionSummaryData; onDone: () => void }) {
  const saveRoutine = useAppStore((state) => state.saveRoutine);
  const [name, setName] = useState(summary.session.title);
  const [saved, setSaved] = useState(false);
  const canSave = summary.session.entries.length > 0;

  return (
    <SafeAreaView style={styles.root} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.summaryScroll} showsVerticalScrollIndicator={false}>
        <View style={{ gap: 4 }}>
          <AppText variant="label" color={palette.ember}>
            Session complete
          </AppText>
          <AppText variant="h1">{summary.session.title}</AppText>
          <AppText variant="body">
            {summary.session.focus} · {summary.sets} working {summary.sets === 1 ? "set" : "sets"}
          </AppText>
        </View>

        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: "row", gap: 18 }}>
            <Stat label="Volume" value={`${Math.round(summary.volume).toLocaleString()} kg`} />
            <Stat label="Working sets" value={`${summary.sets}`} />
            <Stat label="Rating" value={`${summary.scoreBefore} → ${summary.scoreAfter}`} />
          </View>
          <Divider />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <MaterialCommunityIcons name="check-circle" size={18} color={palette.mint} />
            <AppText variant="caption" style={{ flex: 1 }}>
              Saved to your history. Fatigue has been added to the muscles you trained.
            </AppText>
          </View>
        </Card>

        <Card style={{ gap: 8 }}>
          <AppText variant="label" color={summary.prs.length > 0 ? palette.ember : palette.textMuted}>
            Personal records
          </AppText>
          {summary.prs.length > 0 ? (
            summary.prs.map((pr) => (
              <View key={pr} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <MaterialCommunityIcons name="trophy-outline" size={16} color={palette.amber} />
                <AppText variant="bodyStrong" style={{ fontSize: 14 }}>
                  {pr}
                </AppText>
              </View>
            ))
          ) : (
            <AppText variant="caption">
              No PRs this session. Volume still counts toward the block and the next session will use this as its reference.
            </AppText>
          )}
        </Card>

        <Card style={{ gap: 10 }}>
          <AppText variant="bodyStrong">Save this session as a routine</AppText>
          <Field label="Routine name" value={name} onChangeText={setName} maxLength={40} />
          <Button
            label={!canSave ? "No movements to save" : saved ? "Routine saved" : "Save as routine"}
            variant="secondary"
            disabled={saved || !canSave || !name.trim()}
            onPress={() => {
              saveRoutine({
                name,
                focus: summary.session.focus,
                exerciseIds: summary.session.entries.map((entry) => entry.exerciseId),
              });
              setSaved(true);
            }}
          />
          <AppText variant="caption" style={{ fontSize: 10 }}>
            Routines live in Train and start with one tap. They are stored on this device.
          </AppText>
        </Card>

        <Button label="Back to Today" size="lg" onPress={onDone} />
      </ScrollView>
    </SafeAreaView>
  );
}

function SetSheet({
  visible,
  exerciseId,
  session,
  sessions,
  unitSystem,
  bodyweightKg,
  onClose,
  onLog,
}: {
  visible: boolean;
  exerciseId: string | null;
  session: SessionLog;
  sessions: SessionLog[];
  unitSystem: "metric" | "imperial";
  bodyweightKg: number;
  onClose: () => void;
  onLog: (values: LoggedSet) => void;
}) {
  const exercise: Exercise | undefined = exerciseId ? getExercise(exerciseId) : undefined;
  const isBodyweight = exercise?.rankLift ? bodyweightLifts.has(exercise.rankLift) : exercise?.equipment === "bodyweight";

  const currentSets = exerciseId
    ? session.entries.find((entry) => entry.exerciseId === exerciseId)?.sets ?? []
    : [];
  const historical = useMemo(
    () =>
      [...sessions]
        .filter((item) => item.id !== session.id && item.finishedAt)
        .sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0)),
    [sessions, session.id],
  );
  const lastSession = exerciseId
    ? historical.find((item) => item.entries.some((entry) => entry.exerciseId === exerciseId))
    : undefined;
  const lastSets = exerciseId
    ? lastSession?.entries.find((entry) => entry.exerciseId === exerciseId)?.sets ?? []
    : [];
  const seed = currentSets[currentSets.length - 1] ?? lastSets[lastSets.length - 1];

  const [weight, setWeight] = useState(0);
  const [reps, setReps] = useState(8);
  const [rpe, setRpe] = useState(8);
  const [type, setType] = useState<SetType>("working");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!visible) return;
    setWeight(seed ? Number(toDisplayWeight(seed.weightKg, unitSystem).toFixed(1)) : isBodyweight ? 0 : 20);
    setReps(seed?.reps ?? 8);
    setRpe(seed?.rpe ?? 8);
    setType(seed?.type ?? "working");
    setNote(seed?.note ?? "");
  }, [visible, seed?.id, isBodyweight, unitSystem]);

  const workingKg = fromDisplayWeight(weight, unitSystem);
  const ramps = warmupSets(workingKg).slice(0, 4);
  const bar = unitSystem === "imperial" ? 45 : 20;
  const plates = unitSystem === "imperial" ? LB_PLATES : KG_PLATES;
  const displayLoad = toDisplayWeight(workingKg, unitSystem);
  const isBarbell = exercise?.equipment?.toLowerCase().includes("barbell") ?? false;
  const breakdown = isBarbell && displayLoad > bar ? plateBreakdown(displayLoad, bar, plates) : null;
  const rir = rirFromRpe(rpe);

  const applyRamp = (load: number, rampReps: number) => {
    setWeight(Number(toDisplayWeight(load, unitSystem).toFixed(1)));
    setReps(rampReps);
    setType("warmup");
    setRpe(6);
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={exercise?.name ?? "Log set"}
      subtitle={isBodyweight ? "Enter added weight only (0 for bodyweight)" : "Load in working weight"}
      maxHeight="92%"
      footer={
        <Button
          label={`Log ${SET_TYPE_LABEL[type].toLowerCase()} set`}
          size="lg"
          onPress={() =>
            onLog({
              weightKg: Math.max(0, workingKg),
              reps,
              rpe: type === "warmup" ? null : rpe,
              bodyweight: isBodyweight,
              type,
              rir: type === "warmup" ? null : rir,
              note: note.trim() || undefined,
            })
          }
        />
      }
    >
      <View style={{ gap: 10 }}>
        <View style={{ gap: 6 }}>
          <AppText variant="label">Set type</AppText>
          <View style={{ flexDirection: "row", gap: 5 }}>
            {(["warmup", "working", "failure", "drop"] as SetType[]).map((option) => {
              const active = type === option;
              const color = TYPE_COLOR[option];
              return (
                <Pressable
                  key={option}
                  onPress={() => setType(option)}
                  style={[
                    styles.typeOption,
                    { borderColor: active ? color : palette.hairline, backgroundColor: active ? `${color}18` : palette.surface },
                  ]}
                >
                  <AppText variant="label" color={active ? color : palette.textMuted} style={{ fontSize: 8 }}>
                    {SET_TYPE_LABEL[option]}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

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
        {breakdown ? (
          <AppText variant="caption" color={breakdown.leftover > 0.01 ? palette.amber : palette.textDim} style={{ fontSize: 10 }}>
            Per side: {plateLabel(breakdown.perSide)}
            {breakdown.leftover > 0.01 ? ` · closest ${breakdown.achievable} ${unitSystem === "imperial" ? "lb" : "kg"}` : ""}
          </AppText>
        ) : null}

        <Stepper label="Reps" value={reps} onChange={setReps} step={1} min={1} max={60} />
        <Stepper label="RPE" value={rpe} onChange={setRpe} step={0.5} min={5} max={10} precision={1} />
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <AppText variant="caption" style={{ fontSize: 10 }}>
            ≈ {rir ?? "—"} reps in reserve
          </AppText>
          <View style={{ flexDirection: "row", gap: 4 }}>
            {[0, 1, 2, 3, 4].map((value) => (
              <Pressable
                key={value}
                onPress={() => setRpe(10 - value)}
                style={[styles.rirChip, rir === value && styles.rirChipActive]}
              >
                <AppText variant="label" color={rir === value ? palette.black : palette.textDim} style={{ fontSize: 7.5 }}>
                  {value}
                </AppText>
              </Pressable>
            ))}
          </View>
        </View>

        {ramps.length > 0 ? (
          <View style={{ gap: 6 }}>
            <AppText variant="label">Warm-up ramp</AppText>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5 }}>
              {ramps.map((ramp) => (
                <Pressable key={`${ramp.load}-${ramp.reps}`} onPress={() => applyRamp(ramp.load, ramp.reps)} style={styles.rampChip}>
                  <AppText variant="caption" style={{ fontSize: 10 }}>
                    {formatWeight(ramp.load, unitSystem)} × {ramp.reps}
                  </AppText>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {lastSets.length > 0 ? (
          <View style={{ gap: 5 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <AppText variant="label">Last time</AppText>
              <AppText variant="caption" style={{ fontSize: 9.5 }}>
                {lastSession?.finishedAt ? formatShortDate(new Date(lastSession.finishedAt)) : ""}
              </AppText>
            </View>
            {lastSets.slice(-4).map((set) => (
              <View key={set.id} style={styles.lastRow}>
                <AppText variant="label" color={TYPE_COLOR[set.type ?? "working"]} style={{ fontSize: 7, width: 30 }}>
                  {SET_TYPE_SHORT[set.type ?? "working"]}
                </AppText>
                <AppText variant="caption" style={{ flex: 1, fontSize: 10 }}>
                  {formatWeight(set.weightKg, unitSystem)} × {set.reps}
                </AppText>
                <AppText variant="caption" style={{ fontSize: 9.5 }}>
                  {set.rpe != null ? `RPE ${set.rpe}` : ""}
                </AppText>
              </View>
            ))}
          </View>
        ) : null}

        <Field label="Set note (optional)" value={note} onChangeText={setNote} placeholder="Cue, pain, tempo…" maxLength={120} />

        {isBodyweight && bodyweightKg > 0 ? (
          <AppText variant="caption">
            Bodyweight {formatWeight(bodyweightKg, unitSystem)} is included in the rank calculation.
          </AppText>
        ) : null}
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
  summaryScroll: { padding: 20, gap: 16, paddingBottom: 48 },
  restBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "rgba(255,90,31,0.08)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,90,31,0.2)",
  },
  restTrack: { height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.1)", overflow: "hidden" },
  restFill: { height: "100%", backgroundColor: palette.ember },
  restBtn: {
    borderWidth: 1,
    borderColor: "rgba(255,90,31,0.3)",
    borderRadius: radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 4,
    minWidth: 30,
    alignItems: "center",
  },
  exerciseHeader: { flexDirection: "row", alignItems: "center", gap: 7, padding: 12 },
  thumb: { width: 42, height: 42, borderRadius: 8, backgroundColor: palette.elevated },
  miniIcon: { width: 22, alignItems: "center", justifyContent: "center" },
  ssBadge: { borderWidth: 1, borderColor: "rgba(111,227,193,0.4)", borderRadius: 3, paddingHorizontal: 4, paddingVertical: 1 },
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
  typeBadge: { borderWidth: 1, borderRadius: 3, paddingHorizontal: 3, paddingVertical: 1 },
  prBadge: { backgroundColor: palette.ember, borderRadius: 3, paddingHorizontal: 4, paddingVertical: 1 },
  addSet: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 12 },
  typeOption: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  rirChip: {
    width: 24,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: palette.hairline,
  },
  rirChipActive: { backgroundColor: palette.mint, borderColor: palette.mint },
  rampChip: {
    borderWidth: 1,
    borderColor: "rgba(127,166,255,0.3)",
    backgroundColor: "rgba(127,166,255,0.08)",
    borderRadius: radius.sm,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  lastRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
});
