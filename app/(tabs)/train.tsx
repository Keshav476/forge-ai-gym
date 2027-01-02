import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import type { PlanDay } from "@shared/domain";

import { AppHeader } from "@/components/app-header";
import { AppText } from "@/components/ui/text";
import { Button, Card, Chip, Divider } from "@/components/ui/primitives";
import { Screen, SectionHeader } from "@/components/ui/screen";
import { palette, radius } from "@/lib/design/tokens";
import { EXERCISES, featuredExercises, getExercise } from "@/lib/data/exercises";
import { weekSchedule } from "@/lib/domain/schedule";
import { useActivePlan, useAppStore } from "@/lib/store/useAppStore";
import { useRoutines } from "@/lib/store/selectors";
import { formatRelative } from "@/lib/utils/format";

const QUICK_ACTIONS = [
  { label: "Build", icon: "creation", href: "/plan/generate" as const, hint: "New block" },
  { label: "Library", icon: "bookshelf", href: "/library" as const, hint: `${EXERCISES.length} moves` },
  { label: "Tools", icon: "tools", href: "/tools" as const, hint: "Plates" },
  { label: "Rehab", icon: "bandage", href: "/rehab" as const, hint: "Protocols" },
  { label: "Progress", icon: "chart-line", href: "/progress" as const, hint: "History" },
];

export default function TrainScreen() {
  const router = useRouter();
  const plan = useActivePlan();
  const sessions = useAppStore((state) => state.sessions);
  const startSession = useAppStore((state) => state.startSession);
  const routines = useRoutines();
  const startRoutine = useAppStore((state) => state.startRoutine);
  const deleteRoutine = useAppStore((state) => state.deleteRoutine);

  const planSessions = plan ? sessions.filter((session) => session.planId === plan.id) : [];
  const featured = featuredExercises(5);
  const schedule = weekSchedule(plan, sessions);

  const startDay = (day: PlanDay) => {
    if (!plan) return;
    startSession({
      planId: plan.id,
      dayId: day.id,
      title: day.label,
      focus: day.focus,
      exercises: day.exercises.map((exercise) => ({ exerciseId: exercise.exerciseId })),
    });
    router.push("/session/active");
  };

  const beginRoutine = (id: string) => {
    startRoutine(id);
    router.push("/session/active");
  };

  const confirmDeleteRoutine = (id: string, name: string) => {
    Alert.alert("Delete routine?", `${name} will be removed from this device.`, [
      { text: "Keep", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteRoutine(id) },
    ]);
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
            <MaterialCommunityIcons name={action.icon as never} size={19} color={palette.ember} />
            <AppText variant="bodyStrong" style={{ fontSize: 11.5 }} numberOfLines={1}>
              {action.label}
            </AppText>
            <AppText variant="caption" style={{ fontSize: 8.5 }} numberOfLines={1}>
              {action.hint}
            </AppText>
          </Pressable>
        ))}
      </View>

      {plan ? (
        <View style={{ gap: 12 }}>
          <Card accent style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
              <View style={{ flex: 1, gap: 4 }}>
                <AppText variant="label" color={palette.ember}>
                  On-device coach · {plan.weeks} weeks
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
            <AppText variant="body" style={{ fontSize: 13 }} numberOfLines={3}>
              {plan.rationale}
            </AppText>
          </Card>

          <SectionHeader title="This week" eyebrow="Mon – Sun" action="Edit plan" onAction={() => router.push(`/plan/${plan.id}`)} />
          <Card padded={false}>
            {schedule.map((entry, index) => {
              const done = Boolean(entry.session);
              const isToday = entry.status === "today";
              const statusColor = done
                ? palette.mint
                : isToday
                  ? palette.ember
                  : entry.status === "missed"
                    ? palette.red
                    : palette.textMuted;
              return (
                <View key={entry.dateKey}>
                  {index > 0 ? <Divider /> : null}
                  <View style={[styles.scheduleRow, isToday && styles.scheduleToday]}>
                    <View style={[styles.dateBox, isToday && { borderColor: palette.ember, backgroundColor: "rgba(255,90,31,0.08)" }]}>
                      <AppText variant="label" color={isToday ? palette.ember : palette.textMuted} style={{ fontSize: 7.5 }}>
                        {entry.weekday}
                      </AppText>
                      <AppText variant="metricSmall" style={{ fontSize: 15 }}>
                        {entry.date.getDate()}
                      </AppText>
                    </View>
                    <View style={{ flex: 1, gap: 1 }}>
                      <AppText variant="bodyStrong" style={{ fontSize: 13.5 }} numberOfLines={1}>
                        {entry.day ? entry.day.label : "Rest day"}
                      </AppText>
                      <AppText variant="caption" style={{ fontSize: 9.5 }} numberOfLines={1}>
                        {entry.day
                          ? `${entry.day.focus} · ${entry.day.exercises.length} moves`
                          : "Recovery, walk, mobility"}
                      </AppText>
                    </View>
                    {done ? (
                      <Pressable onPress={() => router.push(`/history/${entry.session!.id}`)} style={styles.statusAction}>
                        <MaterialCommunityIcons name="check-circle" size={15} color={palette.mint} />
                        <AppText variant="label" color={palette.mint} style={{ fontSize: 7.5 }}>
                          Done
                        </AppText>
                      </Pressable>
                    ) : entry.status === "rest" ? (
                      <MaterialCommunityIcons name="weather-night" size={16} color={palette.textMuted} />
                    ) : entry.status === "today" ? (
                      <Button label="Start" size="sm" onPress={() => entry.day && startDay(entry.day)} />
                    ) : entry.status === "missed" ? (
                      <Button label="Log" size="sm" variant="secondary" onPress={() => entry.day && startDay(entry.day)} />
                    ) : (
                      <AppText variant="label" color={statusColor} style={{ fontSize: 7.5 }}>
                        {entry.day ? "Planned" : "Rest"}
                      </AppText>
                    )}
                  </View>
                </View>
              );
            })}
          </Card>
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

      <SectionHeader title="My routines" eyebrow={`${routines.length} saved`} action="How?" onAction={() => router.push("/tools")} />
      {routines.length > 0 ? (
        <Card padded={false}>
          {routines.map((routine, index) => (
            <View key={routine.id}>
              {index > 0 ? <Divider /> : null}
              <View style={styles.routineRow}>
                <View style={styles.routineIcon}>
                  <MaterialCommunityIcons name="repeat-variant" size={18} color={palette.mint} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="bodyStrong" style={{ fontSize: 13.5 }} numberOfLines={1}>
                    {routine.name}
                  </AppText>
                  <AppText variant="caption" numberOfLines={1}>
                    {routine.focus} · {routine.exerciseIds.length} moves
                  </AppText>
                </View>
                <Button label="Start" size="sm" variant="secondary" onPress={() => beginRoutine(routine.id)} />
                <Pressable onPress={() => confirmDeleteRoutine(routine.id, routine.name)} hitSlop={8} style={{ padding: 4 }}>
                  <MaterialCommunityIcons name="trash-can-outline" size={16} color={palette.textMuted} />
                </Pressable>
              </View>
            </View>
          ))}
        </Card>
      ) : (
        <Card style={{ gap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <MaterialCommunityIcons name="content-save-outline" size={20} color={palette.mint} />
            <View style={{ flex: 1 }}>
              <AppText variant="bodyStrong">Save a routine from any session</AppText>
              <AppText variant="caption">Finish a workout, then tap “Save as routine” on the summary.</AppText>
            </View>
          </View>
        </Card>
      )}

      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={styles.toolIcon}>
            <MaterialCommunityIcons name="calculator-variant-outline" size={19} color={palette.amber} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong">Lifting tools</AppText>
            <AppText variant="caption">Plate math, 1RM percentages and a warm-up ramp.</AppText>
          </View>
        </View>
        <Button label="Open tools" variant="secondary" onPress={() => router.push("/tools")} />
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

      <SectionHeader title="Workout library" eyebrow="Featured" action={`All ${EXERCISES.length}`} onAction={() => router.push("/library")} />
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

      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {["Squat", "Bench", "Deadlift", "Pull-up"].map((lift) => (
          <Chip key={lift} label={lift} onPress={() => router.push(`/library?q=${encodeURIComponent(lift)}`)} />
        ))}
      </View>

      {plan ? (
        <Card style={{ gap: 8 }}>
          <AppText variant="label">Movements in this block</AppText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {Array.from(new Set(plan.days.flatMap((day) => day.exercises.map((exercise) => exercise.exerciseId))))
              .slice(0, 12)
              .map((id) => (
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
  quickRow: { flexDirection: "row", gap: 6 },
  quick: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.hairline,
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: 6,
    gap: 3,
    alignItems: "flex-start",
  },
  linkBtn: {
    borderWidth: 1,
    borderColor: palette.hairlineStrong,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  scheduleRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 9 },
  scheduleToday: { backgroundColor: "rgba(255,90,31,0.045)" },
  dateBox: {
    width: 42,
    height: 44,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: palette.hairline,
    alignItems: "center",
    justifyContent: "center",
    gap: 0,
  },
  statusAction: { alignItems: "center", gap: 1, minWidth: 40 },
  routineRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 10 },
  routineIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "rgba(111,227,193,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  toolIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255,176,32,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  exerciseRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
  thumb: { width: 46, height: 46, borderRadius: 8, backgroundColor: palette.elevated },
  rankDot: { borderWidth: 1, borderColor: "rgba(255,90,31,0.4)", borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2 },
  tag: { backgroundColor: palette.elevated, borderRadius: 4, paddingHorizontal: 7, paddingVertical: 4 },
});
