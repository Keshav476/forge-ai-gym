import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import type { AiPlanResponse, Plan } from "@shared/domain";

import { BackHeader } from "@/components/app-header";
import { AppText } from "@/components/ui/text";
import { Badge, Button, Card, Divider } from "@/components/ui/primitives";
import { Field } from "@/components/ui/form";
import { Sheet } from "@/components/ui/sheet";
import { Screen, SectionHeader } from "@/components/ui/screen";
import { palette } from "@/lib/design/tokens";
import { EXERCISES, getExercise } from "@/lib/data/exercises";
import { buildPlan, promptCatalog, validateAiPlan } from "@/lib/domain/plan";
import { useAppStore } from "@/lib/store/useAppStore";
import { trpc } from "@/lib/trpc";
import { formatShortDate } from "@/lib/utils/format";

export default function PlanDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const plan = useAppStore((state) => state.plans.find((item) => item.id === id));
  const activePlanId = useAppStore((state) => state.activePlanId);
  const profile = useAppStore((state) => state.profile);
  const sessions = useAppStore((state) => state.sessions);
  const savePlan = useAppStore((state) => state.savePlan);
  const activatePlan = useAppStore((state) => state.activatePlan);
  const deletePlan = useAppStore((state) => state.deletePlan);
  const startSession = useAppStore((state) => state.startSession);
  const activeSession = useAppStore((state) => state.activeSession);
  const adjust = trpc.ai.adjustPlan.useMutation();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [instruction, setInstruction] = useState("");
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (!plan || !profile) {
    return (
      <Screen>
        <BackHeader title="Plan" />
        <AppText variant="body">This block is no longer stored on the device.</AppText>
      </Screen>
    );
  }

  const completedByDay = (dayId: string) =>
    sessions.filter((session) => session.planId === plan.id && session.dayId === dayId).length;

  const onStartDay = (dayId: string) => {
    const day = plan.days.find((item) => item.id === dayId);
    if (!day) return;
    if (activeSession) {
      Alert.alert("Session in progress", "Finish or discard the current session before starting this day.");
      return;
    }
    startSession({
      planId: plan.id,
      dayId: day.id,
      title: `${plan.name} · ${day.label}`,
      focus: day.focus,
      exercises: day.exercises.map((exercise) => ({ exerciseId: exercise.exerciseId })),
    });
    router.push("/session/active");
  };

  const onAdjust = async () => {
    if (instruction.trim().length < 4) return;
    setWorking(true);
    setNotice(null);
    try {
      const result = await adjust.mutateAsync({
        instruction: instruction.trim(),
        profile,
        plan: {
          name: plan.name,
          days: plan.days.map((day) => ({
            label: day.label,
            focus: day.focus,
            rationale: day.rationale,
            exercises: day.exercises.map((exercise) => ({
              exerciseId: exercise.exerciseId,
              sets: exercise.sets,
              reps: exercise.reps,
              rpe: exercise.rpe,
              restSec: exercise.restSec,
              note: exercise.note,
            })),
          })),
        },
        catalog: promptCatalog(profile, EXERCISES),
      });
      if (result.ok && result.plan) {
        const next = validateAiPlan({ ...(result.plan as AiPlanResponse), name: plan.name }, profile, EXERCISES, plan.weeks);
        const merged: Plan = {
          ...next,
          id: plan.id,
          createdAt: plan.createdAt,
          active: plan.active,
          startedAt: plan.startedAt,
          name: plan.name,
          source: "ai",
        };
        savePlan(merged);
        setNotice("The coach rewrote the block. Review the updated days.");
        setSheetOpen(false);
        setInstruction("");
      } else {
        setNotice("The AI coach is unavailable right now. Your plan is untouched.");
      }
    } catch {
      setNotice("Could not reach the planner. Your plan is untouched.");
    } finally {
      setWorking(false);
    }
  };

  const onDelete = () => {
    Alert.alert("Delete block?", "Logged sessions stay in your history.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => { deletePlan(plan.id); router.back(); } },
    ]);
  };

  return (
    <Screen glow>
      <BackHeader
        title="Training block"
        right={
          <AppText variant="label" color={palette.textMuted} onPress={onDelete}>
            Delete
          </AppText>
        }
      />

      <View style={{ gap: 6 }}>
        <AppText variant="label" color={palette.ember}>
          {plan.source === "ai" ? "AI generated" : "Engine built"} · {plan.weeks} weeks
        </AppText>
        <AppText variant="h1">{plan.name}</AppText>
        <AppText variant="caption">
          {plan.daysPerWeek} days / week · created {formatShortDate(new Date(plan.createdAt))} · {plan.days.length} sessions in rotation
        </AppText>
      </View>

      <Card style={{ gap: 10 }}>
        <AppText variant="body" style={{ fontSize: 13.5 }}>
          {plan.rationale}
        </AppText>
        <Divider />
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          <Badge label={plan.goal} color={palette.text} bg={palette.elevated} />
          {activePlanId === plan.id ? <Badge label="active block" color={palette.mint} bg="rgba(111,227,193,0.12)" /> : null}
        </View>
      </Card>

      {notice ? (
        <Card style={{ borderColor: "rgba(255,176,32,0.4)" }}>
          <AppText variant="caption" color={palette.amber}>
            {notice}
          </AppText>
        </Card>
      ) : null}

      <View style={{ flexDirection: "row", gap: 8 }}>
        <Button
          label={activePlanId === plan.id ? "Active block" : "Make active"}
          variant={activePlanId === plan.id ? "secondary" : "primary"}
          disabled={activePlanId === plan.id}
          onPress={() => activatePlan(plan.id)}
          style={{ flex: 1 }}
        />
        <Button label="Adjust with AI" variant="secondary" onPress={() => setSheetOpen(true)} style={{ flex: 1 }} />
      </View>

      <SectionHeader title="Days" eyebrow={`${plan.days.length} in rotation`} />
      {plan.days.map((day, index) => (
        <Card key={day.id} style={{ gap: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={styles.dayBadge}>
              <AppText variant="metricSmall" color={palette.ember} style={{ fontSize: 14 }}>
                {`${index + 1}`.padStart(2, "0")}
              </AppText>
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="h3">{day.label}</AppText>
              <AppText variant="caption">
                {day.focus} · {day.exercises.length} movements · {day.estimatedMinutes} min
              </AppText>
            </View>
            {completedByDay(day.id) > 0 ? (
              <AppText variant="label" color={palette.mint}>
                ×{completedByDay(day.id)}
              </AppText>
            ) : null}
          </View>

          <View style={{ gap: 8 }}>
            {day.exercises.map((item) => {
              const exercise = getExercise(item.exerciseId);
              return (
                <View key={item.exerciseId} style={styles.exerciseRow}>
                  <View style={{ flex: 1, gap: 1 }}>
                    <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
                      {exercise?.name ?? item.exerciseId}
                    </AppText>
                    <AppText variant="caption" style={{ fontSize: 10.5 }}>
                      {item.note || exercise?.primary.join(" · ")}
                    </AppText>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <AppText variant="metricSmall" style={{ fontSize: 12 }}>
                      {item.sets} × {item.reps}
                    </AppText>
                    <AppText variant="caption" style={{ fontSize: 10 }}>
                      RPE {item.rpe} · {item.restSec}s
                    </AppText>
                  </View>
                </View>
              );
            })}
          </View>

          {day.rationale ? (
            <AppText variant="caption" style={{ fontSize: 10.5, lineHeight: 15 }}>
              {day.rationale}
            </AppText>
          ) : null}

          <Button label="Start this day" onPress={() => onStartDay(day.id)} variant="secondary" />
        </Card>
      ))}

      <Card style={{ gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <MaterialCommunityIcons name="swap-horizontal" size={16} color={palette.ember} />
          <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
            Rebuild from scratch
          </AppText>
        </View>
        <AppText variant="caption">
          The engine can rebuild this block around your current equipment, injuries and fatigue without the AI.
        </AppText>
        <Button
          label="Rebuild with engine"
          variant="ghost"
          onPress={() => {
            const rebuilt = buildPlan(profile, EXERCISES, { weeks: plan.weeks });
            savePlan({ ...rebuilt, id: plan.id, name: plan.name, active: plan.active });
            setNotice("Engine rebuilt the block using your current constraints.");
          }}
        />
      </Card>

      <Sheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Adjust with AI"
        subtitle="Tell the coach what to change. Unchanged days stay as they are."
        footer={
          <Button
            label={working ? "Rewriting block" : "Apply changes"}
            onPress={onAdjust}
            loading={working}
            disabled={instruction.trim().length < 4 || working}
          />
        }
      >
        <Field
          label="Instruction"
          value={instruction}
          onChangeText={setInstruction}
          placeholder="Swap barbell bench for dumbbells, add a pull day, drop volume 20%"
          multiline
          maxLength={300}
        />
        <View style={{ gap: 6 }}>
          {["Swap barbell lifts for dumbbells", "Add a dedicated arm day", "Reduce weekly volume by 20%"].map((preset) => (
            <AppText
              key={preset}
              variant="caption"
              color={palette.ember}
              onPress={() => setInstruction(preset)}
            >
              {preset}
            </AppText>
          ))}
        </View>
        <AppText variant="caption" style={{ fontSize: 10.5 }}>
          The model can only use exercises from the library that fit your equipment and injuries. Output is validated before it replaces anything.
        </AppText>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  dayBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,90,31,0.10)",
    borderWidth: 1,
    borderColor: "rgba(255,90,31,0.3)",
  },
  exerciseRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.025)",
  },
});
