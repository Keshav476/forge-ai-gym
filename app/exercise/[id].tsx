import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";

import { BackHeader } from "@/components/app-header";
import { AppText } from "@/components/ui/text";
import { Badge, Button, Card, Divider } from "@/components/ui/primitives";
import { Sparkline } from "@/components/ui/charts";
import { Screen, SectionHeader } from "@/components/ui/screen";
import { palette, tierColors } from "@/lib/design/tokens";
import { alternativesFor, getExercise } from "@/lib/data/exercises";
import { estimate1RM, LIFT_STANDARDS, buildLiftRank } from "@/lib/domain/rank";
import { useAppStore } from "@/lib/store/useAppStore";
import { useExerciseHistory, useStrength } from "@/lib/store/selectors";
import { formatShortDate, formatWeight } from "@/lib/utils/format";

export default function ExerciseDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const exercise = getExercise(id ?? "");
  const profile = useAppStore((state) => state.profile);
  const sessions = useAppStore((state) => state.sessions);
  const activeSession = useAppStore((state) => state.activeSession);
  const addExercise = useAppStore((state) => state.addExercise);
  const startSession = useAppStore((state) => state.startSession);
  const strength = useStrength();
  const exerciseHistory = useExerciseHistory(exercise?.id ?? "");

  if (!exercise) {
    return (
      <Screen>
        <BackHeader title="Exercise" />
        <AppText variant="body">That movement is not in the library.</AppText>
      </Screen>
    );
  }

  const alternatives = alternativesFor(exercise, 4);
  const liftRank = strength.lifts.find((lift) => lift.exerciseId === exercise.id);
  const historyPoints = exerciseHistory
    .map((item) => {
      const working = item.sets.filter((set) => set.type !== "warmup");
      const values = working.map((set) => {
        const base = set.bodyweight ? (profile?.weightKg ?? 0) : 0;
        return estimate1RM(base + set.weightKg, set.reps);
      });
      return values.length ? Math.max(...values) : 0;
    })
    .filter((value) => value > 0);

  const personalBest = (() => {
    let best = 0;
    let detail = "";
    for (const session of sessions) {
      for (const entry of session.entries) {
        if (entry.exerciseId !== exercise.id) continue;
        for (const set of entry.sets) {
          const base = set.bodyweight ? (profile?.weightKg ?? 0) : 0;
          const value = estimate1RM(set.bodyweight ? base + set.weightKg : set.weightKg, set.reps);
          if (value > best) {
            best = value;
            detail = `${set.weightKg} × ${set.reps}`;
          }
        }
      }
    }
    return best > 0 ? { e1rm: best, detail } : null;
  })();

  return (
    <Screen glow>
      <BackHeader title="Movement" />
      {exercise.image ? (
        <View style={styles.hero}>
          <Image source={{ uri: exercise.image }} style={styles.heroImage} contentFit="cover" transition={200} />
          <View style={styles.heroOverlay} />
          <View style={styles.heroText}>
            <AppText variant="label" color={palette.ember}>
              {exercise.category} · {exercise.equipment}
            </AppText>
            <AppText variant="h1" style={{ fontSize: 30 }} numberOfLines={2}>
              {exercise.name}
            </AppText>
          </View>
        </View>
      ) : (
        <View style={{ gap: 6 }}>
          <AppText variant="label" color={palette.ember}>
            {exercise.category} · {exercise.equipment}
          </AppText>
          <AppText variant="h1">{exercise.name}</AppText>
        </View>
      )}

      <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
        <Badge label={exercise.level} color={palette.text} bg={palette.elevated} />
        <Badge label={exercise.mechanic} color={palette.textDim} bg={palette.elevated} />
        <Badge label={exercise.pattern.replace(/_/g, " ")} color={palette.ember} />
        {exercise.rankLift ? <Badge label="rankable" color={palette.mint} bg="rgba(111,227,193,0.1)" /> : null}
      </View>

      <Card style={{ gap: 10 }}>
        <AppText variant="label">Muscles</AppText>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {exercise.primary.map((muscle) => (
            <View key={muscle} style={styles.muscleTag}>
              <AppText variant="caption" color={palette.text} style={{ fontSize: 11 }}>
                {muscle}
              </AppText>
            </View>
          ))}
          {exercise.secondary.map((muscle) => (
            <View key={muscle} style={[styles.muscleTag, { backgroundColor: "transparent" }]}>
              <AppText variant="caption" style={{ fontSize: 11 }}>
                {muscle}
              </AppText>
            </View>
          ))}
        </View>
      </Card>

      {exercise.rankLift ? (
        <Card accent style={{ gap: 8 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <AppText variant="label" color={palette.ember}>
              Strength standard · {LIFT_STANDARDS[exercise.rankLift].label}
            </AppText>
            {liftRank ? (
              <AppText variant="label" color={tierColors[liftRank.tier].base}>
                {liftRank.tier} · {liftRank.score}
              </AppText>
            ) : null}
          </View>
          {personalBest ? (
            <AppText variant="metricSmall" style={{ fontSize: 18 }}>
              Best e1RM {formatWeight(personalBest.e1rm, profile?.unitSystem ?? "metric")}
            </AppText>
          ) : (
            <AppText variant="body" style={{ fontSize: 13 }}>
              No working sets logged yet. Your first set creates the rating.
            </AppText>
          )}
          {profile ? (
            <AppText variant="caption">
              Scaled for a {profile.age}-year-old {profile.sex} at {formatWeight(profile.weightKg, profile.unitSystem)}.
              {exercise.rankLift === "pullup" || exercise.rankLift === "dip" || exercise.rankLift === "pushup"
                ? " Bodyweight is included; log added load only."
                : ""}
            </AppText>
          ) : null}
        </Card>
      ) : null}

      {exerciseHistory.length > 0 ? (
        <>
          <SectionHeader title="Your history" eyebrow={`${exerciseHistory.length} sessions`} />
          <Card style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
              <AppText variant="label">Best e1RM trend</AppText>
              <AppText variant="metricSmall" style={{ fontSize: 15 }}>
                {historyPoints.length ? formatWeight(historyPoints[historyPoints.length - 1], profile?.unitSystem ?? "metric") : "—"}
              </AppText>
            </View>
            <Sparkline
              values={historyPoints.slice(-10)}
              width={300}
              height={62}
              color={palette.mint}
              fill="rgba(111,227,193,0.14)"
              emptyLabel="Two sessions create a trend"
            />
            {exerciseHistory
              .slice(-3)
              .reverse()
              .map((item) => {
                const working = item.sets.filter((set) => set.type !== "warmup");
                const top = working.reduce<typeof working[number] | null>(
                  (best, set) => (!best || estimate1RM(set.weightKg, set.reps) > estimate1RM(best.weightKg, best.reps) ? set : best),
                  null,
                );
                return (
                  <View key={item.session.id} style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                    <AppText variant="caption" style={{ flex: 1 }} numberOfLines={1}>
                      {formatShortDate(new Date(item.session.finishedAt ?? item.session.startedAt))}
                    </AppText>
                    <AppText variant="caption" color={palette.textDim}>
                      {top ? `${formatWeight(top.weightKg, profile?.unitSystem ?? "metric")} × ${top.reps}` : "—"}
                    </AppText>
                  </View>
                );
              })}
          </Card>
        </>
      ) : null}

      <SectionHeader title="How to perform it" eyebrow={`${exercise.steps.length} steps`} />
      <Card style={{ gap: 12 }}>
        {exercise.steps.map((step, index) => (
          <View key={index} style={{ flexDirection: "row", gap: 10 }}>
            <AppText variant="metricSmall" color={palette.ember} style={{ fontSize: 12 }}>
              {`${index + 1}`.padStart(2, "0")}
            </AppText>
            <AppText variant="body" style={{ flex: 1, fontSize: 13.5 }}>
              {step}
            </AppText>
          </View>
        ))}
        {exercise.steps.length === 0 ? <AppText variant="caption">No instructions recorded for this movement.</AppText> : null}
      </Card>

      {alternatives.length > 0 ? (
        <>
          <SectionHeader title="Alternatives" eyebrow="Same pattern, same kit" />
          <Card padded={false}>
            {alternatives.map((item, index) => (
              <View key={item.id}>
                {index > 0 ? <Divider /> : null}
                <View style={styles.altRow}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
                      {item.name}
                    </AppText>
                    <AppText variant="caption">{item.level} · {item.primary.join(" · ")}</AppText>
                  </View>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={18}
                    color={palette.textMuted}
                    onPress={() => router.push(`/exercise/${item.id}`)}
                  />
                </View>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {activeSession ? (
        <Button
          label="Add to current session"
          onPress={() => {
            addExercise(exercise.id);
            router.push("/session/active");
          }}
        />
      ) : (
        <Button
          label="Start a session with this"
          onPress={() => {
            startSession({ title: "Freestyle", focus: exercise.primary.join(" · "), exercises: [{ exerciseId: exercise.id }] });
            router.push("/session/active");
          }}
        />
      )}
      <AppText variant="caption" style={{ fontSize: 10.5 }}>
        Demo image and instructions from the open free-exercise-db dataset (Unlicense).
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { height: 220, borderRadius: 18, overflow: "hidden", backgroundColor: palette.elevated },
  heroImage: { width: "100%", height: "100%" },
  heroOverlay: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "rgba(6,6,7,0.45)" },
  heroText: { position: "absolute", left: 16, right: 16, bottom: 14, gap: 2 },
  muscleTag: { backgroundColor: palette.elevated, borderRadius: 5, paddingHorizontal: 8, paddingVertical: 4 },
  altRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12 },
});
