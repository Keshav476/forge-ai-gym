import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import type { SessionLog, SetType } from "@shared/domain";

import { BackHeader } from "@/components/app-header";
import { AppText } from "@/components/ui/text";
import { Button, Card, Divider, EmptyState } from "@/components/ui/primitives";
import { Screen, SectionHeader } from "@/components/ui/screen";
import { palette, radius } from "@/lib/design/tokens";
import { getExercise } from "@/lib/data/exercises";
import { SET_TYPE_LABEL, SET_TYPE_SHORT } from "@/lib/domain/lifting";
import { estimate1RM } from "@/lib/domain/rank";
import { useAppStore } from "@/lib/store/useAppStore";
import {
  formatRelative,
  formatShortDate,
  formatWeight,
  sessionSets,
  sessionVolume,
} from "@/lib/utils/format";

const TYPE_COLOR: Record<SetType, string> = {
  warmup: palette.blue,
  working: palette.textDim,
  failure: palette.red,
  drop: palette.amber,
};

const bodyweightLifts = new Set(["pullup", "dip", "pushup"]);

export default function SessionDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const sessions = useAppStore((state) => state.sessions);
  const profile = useAppStore((state) => state.profile);
  const plans = useAppStore((state) => state.plans);
  const startSession = useAppStore((state) => state.startSession);
  const saveRoutine = useAppStore((state) => state.saveRoutine);
  const [routineSaved, setRoutineSaved] = useState(false);

  const session = sessions.find((item) => item.id === id);

  if (!session) {
    return (
      <Screen>
        <BackHeader title="Session" />
        <EmptyState
          title="Session not found"
          body="It may have been removed when the local data was reset."
          action={<Button label="Back to history" variant="secondary" onPress={() => router.replace("/history")} />}
          icon={<MaterialCommunityIcons name="history" size={28} color={palette.textMuted} />}
        />
      </Screen>
    );
  }

  const units = profile?.unitSystem ?? "metric";
  const plan = plans.find((item) => item.id === session.planId);
  const duration = Math.max(1, Math.round(((session.finishedAt ?? session.startedAt) - session.startedAt) / 60000));

  const priorBest = (exerciseId: string): number => {
    let best = 0;
    for (const past of sessions) {
      if (past.id === session.id) continue;
      if ((past.finishedAt ?? past.startedAt) >= session.startedAt) continue;
      for (const entry of past.entries) {
        if (entry.exerciseId !== exerciseId) continue;
        const exercise = getExercise(exerciseId);
        for (const set of entry.sets) {
          if (set.type === "warmup") continue;
          const base = set.bodyweight || (exercise?.rankLift && bodyweightLifts.has(exercise.rankLift)) ? (profile?.weightKg ?? 0) : 0;
          best = Math.max(best, estimate1RM(base + set.weightKg, set.reps));
        }
      }
    }
    return best;
  };

  const repeat = () => {
    startSession({
      planId: session.planId,
      dayId: session.dayId,
      title: session.title,
      focus: session.focus,
      exercises: session.entries.map((entry) => ({ exerciseId: entry.exerciseId })),
      rehab: session.rehab,
    });
    router.push("/session/active");
  };

  return (
    <Screen glow>
      <BackHeader title="Session" />

      <View style={{ gap: 4 }}>
        <AppText variant="label" color={palette.ember}>
          {formatShortDate(new Date(session.finishedAt ?? session.startedAt))} · {formatRelative(session.finishedAt)}
        </AppText>
        <AppText variant="h1">{session.title}</AppText>
        <AppText variant="body">
          {session.focus}
          {plan ? ` · ${plan.name}` : ""}
        </AppText>
      </View>

      <Card style={{ gap: 12 }}>
        <View style={styles.statsRow}>
          <Stat label="Duration" value={`${duration} min`} />
          <Stat label="Volume" value={`${Math.round(sessionVolume(session)).toLocaleString()} kg`} />
          <Stat label="Working sets" value={`${sessionSets(session)}`} />
          <Stat label="Moves" value={`${session.entries.length}`} />
        </View>
        <Divider />
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Button label="Repeat workout" onPress={repeat} style={{ flex: 1 }} />
          <Button
            label={routineSaved ? "Routine saved" : "Save routine"}
            variant="secondary"
            disabled={routineSaved || session.entries.length === 0}
            onPress={() => {
              saveRoutine({
                name: session.title,
                focus: session.focus,
                exerciseIds: session.entries.map((entry) => entry.exerciseId),
              });
              setRoutineSaved(true);
            }}
            style={{ flex: 1 }}
          />
        </View>
      </Card>

      {session.notes ? (
        <Card style={{ gap: 6 }}>
          <AppText variant="label" color={palette.amber}>
            Session notes
          </AppText>
          <AppText variant="body" style={{ fontSize: 13 }}>
            {session.notes}
          </AppText>
        </Card>
      ) : null}

      <SectionHeader title="Sets" eyebrow={`${session.entries.length} movements`} />
      {session.entries.length === 0 ? (
        <Card>
          <AppText variant="caption">No sets were logged in this session.</AppText>
        </Card>
      ) : null}

      {session.entries.map((entry) => {
        const exercise = getExercise(entry.exerciseId);
        const prior = priorBest(entry.exerciseId);
        const isBodyweight = exercise?.rankLift ? bodyweightLifts.has(exercise.rankLift) : exercise?.equipment === "bodyweight";
        return (
          <Card key={entry.exerciseId} padded={false} style={{ overflow: "hidden" }}>
            <View style={styles.exerciseHeader}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="bodyStrong">{exercise?.name ?? entry.exerciseId}</AppText>
                <AppText variant="caption">
                  {entry.sets.filter((set) => set.type !== "warmup").length} working sets
                  {entry.supersetId ? " · superset" : ""}
                </AppText>
                {entry.note ? (
                  <AppText variant="caption" color={palette.amber} style={{ fontSize: 10 }}>
                    {entry.note}
                  </AppText>
                ) : null}
              </View>
              <AppText variant="label" color={palette.textMuted}>
                {exercise?.primary.slice(0, 2).join(" · ")}
              </AppText>
            </View>

            <View style={styles.tableHead}>
              <AppText variant="label" style={{ width: 34 }}>
                Set
              </AppText>
              <AppText variant="label" style={{ flex: 1 }}>
                Load
              </AppText>
              <AppText variant="label" style={{ width: 42 }}>
                Reps
              </AppText>
              <AppText variant="label" style={{ width: 50 }}>
                RPE
              </AppText>
            </View>

            {entry.sets.map((set, index) => {
              const type = set.type ?? "working";
              const base = set.bodyweight || isBodyweight ? (profile?.weightKg ?? 0) : 0;
              const isPr = type !== "warmup" && prior > 0 && estimate1RM(base + set.weightKg, set.reps) > prior;
              return (
                <View key={set.id} style={[styles.setRow, type === "warmup" && { opacity: 0.65 }]}>
                  <View style={{ width: 34, flexDirection: "row", alignItems: "center", gap: 4 }}>
                    <AppText variant="caption" style={{ fontSize: 10 }}>
                      {index + 1}
                    </AppText>
                    <View style={[styles.typeBadge, { borderColor: `${TYPE_COLOR[type]}66` }]}>
                      <AppText variant="label" color={TYPE_COLOR[type]} style={{ fontSize: 6.5 }}>
                        {SET_TYPE_SHORT[type]}
                      </AppText>
                    </View>
                  </View>
                  <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 5 }}>
                    <AppText variant="metricSmall" style={{ fontSize: 13 }}>
                      {set.bodyweight
                        ? set.weightKg > 0
                          ? `BW + ${formatWeight(set.weightKg, units)}`
                          : "BW"
                        : formatWeight(set.weightKg, units)}
                    </AppText>
                    {isPr ? (
                      <View style={styles.prBadge}>
                        <AppText variant="label" color={palette.black} style={{ fontSize: 6.5 }}>
                          PR
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                  <AppText variant="metricSmall" style={{ width: 42, fontSize: 13 }}>
                    {set.reps}
                  </AppText>
                  <View style={{ width: 50 }}>
                    <AppText variant="metricSmall" style={{ fontSize: 12, color: palette.textDim }}>
                      {set.rpe ?? "—"}
                    </AppText>
                    <AppText variant="caption" style={{ fontSize: 7.5 }}>
                      {set.rir != null ? `${set.rir} RIR` : SET_TYPE_LABEL[type]}
                    </AppText>
                  </View>
                </View>
              );
            })}
          </Card>
        );
      })}

      <Card style={{ gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <MaterialCommunityIcons name="information-outline" size={16} color={palette.textMuted} />
          <AppText variant="caption" style={{ flex: 1 }}>
            Warm-up sets are excluded from volume, working-set counts and PR detection.
          </AppText>
        </View>
      </Card>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 1 }}>
      <AppText variant="label" style={{ fontSize: 7.5 }}>
        {label}
      </AppText>
      <AppText variant="metricSmall" style={{ fontSize: 13 }}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  statsRow: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  exerciseHeader: { flexDirection: "row", alignItems: "flex-start", gap: 8, padding: 12 },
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
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.04)",
  },
  typeBadge: { borderWidth: 1, borderRadius: 3, paddingHorizontal: 2, paddingVertical: 1 },
  prBadge: { backgroundColor: palette.ember, borderRadius: 3, paddingHorizontal: 4, paddingVertical: 1 },
});
