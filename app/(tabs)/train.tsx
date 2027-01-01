import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { AppHeader } from "@/components/app-header";
import { AppText } from "@/components/ui/text";
import { Button, Card, Chip, Divider } from "@/components/ui/primitives";
import { Screen, SectionHeader } from "@/components/ui/screen";
import { palette, radius } from "@/lib/design/tokens";
import { EXERCISES, featuredExercises, getExercise } from "@/lib/data/exercises";
import { useActivePlan, useAppStore } from "@/lib/store/useAppStore";
import { formatRelative } from "@/lib/utils/format";

const QUICK_ACTIONS = [
  { label: "AI plan", icon: "creation", href: "/plan/generate" as const, hint: "New block" },
  { label: "Library", icon: "bookshelf", href: "/library" as const, hint: `${EXERCISES.length} movements` },
  { label: "Rehab", icon: "bandage", href: "/rehab" as const, hint: "Protocols" },
  { label: "Progress", icon: "chart-line", href: "/progress" as const, hint: "Analytics" },
];

export default function TrainScreen() {
  const router = useRouter();
  const plan = useActivePlan();
  const sessions = useAppStore((state) => state.sessions);
  const startSession = useAppStore((state) => state.startSession);

  const planSessions = plan ? sessions.filter((session) => session.planId === plan.id) : [];
  const featured = featuredExercises(6);

  const startDay = (dayIndex: number) => {
    if (!plan) return;
    const day = plan.days[dayIndex];
    startSession({
      planId: plan.id,
      dayId: day.id,
      title: day.label,
      focus: day.focus,
      exercises: day.exercises.map((exercise) => ({ exerciseId: exercise.exerciseId })),
    });
    router.push("/session/active");
  };

  return (
    <Screen glow>
      <AppHeader title="Train" eyebrow={plan ? "Active block" : "No active block"} showRank={false} />

      <View style={styles.quickRow}>
        {QUICK_ACTIONS.map((action) => (
          <Pressable
            key={action.label}
            onPress={() => router.push(action.href)}
            style={({ pressed }) => [styles.quick, pressed && { opacity: 0.7 }]}
          >
            <MaterialCommunityIcons name={action.icon as never} size={20} color={palette.ember} />
            <AppText variant="bodyStrong" style={{ fontSize: 12.5 }}>
              {action.label}
            </AppText>
            <AppText variant="caption" style={{ fontSize: 9.5 }}>
              {action.hint}
            </AppText>
          </Pressable>
        ))}
      </View>

      {plan ? (
        <View style={{ gap: 12 }}>
          <Card accent style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
              <View style={{ flex: 1, gap: 4 }}>
                <AppText variant="label" color={palette.ember}>
                  {plan.source === "ai" ? "AI generated" : "Engine built"} · {plan.weeks} weeks
                </AppText>
                <AppText variant="h2">{plan.name}</AppText>
                <AppText variant="caption">
                  {plan.daysPerWeek} days/week · {planSessions.length} sessions logged
                  {plan.startedAt ? ` · started ${formatRelative(plan.startedAt)}` : ""}
                </AppText>
              </View>
              <Pressable onPress={() => router.push(`/plan/${plan.id}`)} style={styles.linkBtn}>
                <AppText variant="label" color={palette.textDim}>
                  Open
                </AppText>
              </Pressable>
            </View>
            <AppText variant="body" style={{ fontSize: 13 }}>
              {plan.rationale.slice(0, 180)}
              {plan.rationale.length > 180 ? "…" : ""}
            </AppText>
          </Card>

          <SectionHeader title="This week" eyebrow="Day rotation" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 4 }}>
            {plan.days.map((day, index) => {
              const done = planSessions.some((session) => session.dayId === day.id);
              return (
                <View key={day.id} style={[styles.dayCard, done && styles.dayCardDone]}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <AppText variant="label" color={done ? palette.mint : palette.textMuted}>
                      {`D${index + 1}`}
                    </AppText>
                    {done ? <MaterialCommunityIcons name="check-circle" size={14} color={palette.mint} /> : null}
                  </View>
                  <AppText variant="h3" numberOfLines={1} style={{ fontSize: 16 }}>
                    {day.label}
                  </AppText>
                  <AppText variant="caption" numberOfLines={2} style={{ minHeight: 30 }}>
                    {day.exercises.length} movements · {day.estimatedMinutes} min
                  </AppText>
                  <Button label={done ? "Repeat" : "Start"} size="sm" variant={done ? "secondary" : "primary"} onPress={() => startDay(index)} />
                </View>
              );
            })}
          </ScrollView>
        </View>
      ) : (
        <Card accent style={{ gap: 12 }}>
          <AppText variant="label" color={palette.ember}>
            Start here
          </AppText>
          <AppText variant="h2">No plan yet</AppText>
          <AppText variant="body">
            Forge builds a split around your days, equipment and injuries, then ranks every lift you log.
          </AppText>
          <Button label="Generate my plan" onPress={() => router.push("/plan/generate")} />
        </Card>
      )}

      <SectionHeader title="Workout library" eyebrow="Featured" action="All 897" onAction={() => router.push("/library")} />
      <Card padded={false}>
        {featured.map((exercise, index) => (
          <View key={exercise.id}>
            {index > 0 ? <Divider /> : null}
            <Pressable
              onPress={() => router.push(`/exercise/${exercise.id}`)}
              style={({ pressed }) => [styles.exerciseRow, pressed && { opacity: 0.7 }]}
            >
              <Image
                source={exercise.image ? { uri: exercise.image } : undefined}
                style={styles.thumb}
                contentFit="cover"
                transition={180}
                placeholderContentFit="cover"
              />
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="bodyStrong" numberOfLines={1} style={{ fontSize: 13.5 }}>
                  {exercise.name}
                </AppText>
                <AppText variant="caption" numberOfLines={1}>
                  {exercise.primary.join(" · ")} · {exercise.equipment}
                </AppText>
              </View>
              {exercise.rankLift ? (
                <View style={styles.rankDot}>
                  <AppText variant="label" color={palette.ember} style={{ fontSize: 8 }}>
                    RANK
                  </AppText>
                </View>
              ) : null}
              <MaterialCommunityIcons name="chevron-right" size={18} color={palette.textMuted} />
            </Pressable>
          </View>
        ))}
      </Card>

      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <MaterialCommunityIcons name="plus-circle-outline" size={20} color={palette.mint} />
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong">Freestyle session</AppText>
            <AppText variant="caption">Start empty and add movements as you go.</AppText>
          </View>
        </View>
        <Button
          label="Start empty workout"
          variant="secondary"
          onPress={() => {
            startSession({ title: "Freestyle", focus: "Open session", exercises: [] });
            router.push("/session/active");
          }}
        />
      </Card>

      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {["Squat", "Bench", "Deadlift", "Pull-up"].map((lift) => (
          <Chip key={lift} label={lift} onPress={() => router.push(`/library?q=${encodeURIComponent(lift)}`)} />
        ))}
      </View>

      {plan ? (
        <Card style={{ gap: 8 }}>
          <AppText variant="label">Movements in this block</AppText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {Array.from(new Set(plan.days.flatMap((day) => day.exercises.map((exercise) => exercise.exerciseId)))).slice(0, 12).map((id) => (
              <View key={id} style={styles.tag}>
                <AppText variant="caption" style={{ fontSize: 10.5 }}>
                  {getExercise(id)?.name ?? id}
                </AppText>
              </View>
            ))}
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  quickRow: { flexDirection: "row", gap: 8 },
  quick: {
    flex: 1,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.hairline,
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: 8,
    gap: 4,
    alignItems: "flex-start",
  },
  linkBtn: {
    borderWidth: 1,
    borderColor: palette.hairlineStrong,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  dayCard: {
    width: 168,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.hairline,
    borderRadius: radius.lg,
    padding: 12,
    gap: 6,
  },
  dayCardDone: { borderColor: "rgba(111,227,193,0.3)" },
  exerciseRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
  thumb: { width: 46, height: 46, borderRadius: 8, backgroundColor: palette.elevated },
  rankDot: { borderWidth: 1, borderColor: "rgba(255,90,31,0.4)", borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2 },
  tag: { backgroundColor: palette.elevated, borderRadius: 4, paddingHorizontal: 7, paddingVertical: 4 },
});
