import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, View } from "react-native";

import type { Plan } from "@shared/domain";

import { BackHeader } from "@/components/app-header";
import { AppText } from "@/components/ui/text";
import { Button, Card, Chip } from "@/components/ui/primitives";
import { Field } from "@/components/ui/form";
import { Screen } from "@/components/ui/screen";
import { palette } from "@/lib/design/tokens";
import { EXERCISES, getExercise } from "@/lib/data/exercises";
import { profileFromInstruction } from "@/lib/domain/adjust";
import { buildPlan } from "@/lib/domain/plan";
import { useAppStore } from "@/lib/store/useAppStore";

const NOTES = [
  "Shoulder friendly pressing",
  "Short, dense sessions",
  "Focus on the big three",
  "Add unilateral leg work",
  "Low-impact conditioning",
];

const STAGES = [
  "Reading your profile",
  "Filtering 897 movements",
  "Balancing weekly volume",
  "Writing session rationale",
];

export default function GeneratePlanScreen() {
  const router = useRouter();
  const profile = useAppStore((state) => state.profile);
  const savePlan = useAppStore((state) => state.savePlan);
  const activatePlan = useAppStore((state) => state.activatePlan);

  const [weeks, setWeeks] = useState(6);
  const [notes, setNotes] = useState("");
  const [stage, setStage] = useState(0);
  const [status, setStatus] = useState<"idle" | "working" | "done">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [preview, setPreview] = useState<Plan | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (status !== "working") {
      if (timer.current) clearInterval(timer.current);
      return;
    }
    setStage(0);
    timer.current = setInterval(() => setStage((current) => Math.min(current + 1, STAGES.length - 1)), 2200);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [status]);

  if (!profile) return null;

  const finish = (plan: Plan, note?: string) => {
    setPreview(plan);
    setStatus("done");
    setMessage(note ?? null);
  };

  const run = async () => {
    setStatus("working");
    setMessage(null);
    // A short beat so the stage list reads as work rather than a flash.
    await new Promise((resolve) => setTimeout(resolve, 700));
    const tuned = notes.trim() ? profileFromInstruction(profile, notes) : profile;
    const plan = buildPlan(tuned, EXERCISES, {
      weeks,
      rationale: notes.trim()
        ? `Built around your note: ${notes.trim()}. The on-device coach adjusted the constraints it understood, then filtered the library by equipment, injuries and current fatigue.`
        : undefined,
    });
    finish(plan, "Built on the phone from your profile, equipment, injuries and fatigue. Nothing was uploaded.");
  };

  const save = () => {
    if (!preview) return;
    savePlan(preview);
    activatePlan(preview.id);
    router.replace(`/plan/${preview.id}`);
  };

  return (
    <Screen glow>
      <BackHeader title="Build a block" />
      <View style={{ gap: 6 }}>
        <AppText variant="display">Programmed for you.</AppText>
        <AppText variant="body">
          The on-device coach uses your split, equipment, injuries and current fatigue. Every movement is validated against the library on the phone — no account, no key, no upload.
        </AppText>
      </View>

      {status === "idle" ? (
        <>
          <Card style={{ gap: 14 }}>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1, gap: 4 }}>
                <AppText variant="label">Block length</AppText>
                <AppText variant="metricSmall" style={{ fontSize: 22 }}>
                  {weeks} weeks
                </AppText>
              </View>
              <View style={{ flex: 2 }}>
                <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
                  {[4, 6, 8, 10].map((value) => (
                    <Chip key={value} label={`${value}w`} active={weeks === value} onPress={() => setWeeks(value)} />
                  ))}
                </View>
              </View>
            </View>
            <Field label="Anything the coach should know" value={notes} onChangeText={setNotes} placeholder="e.g. left knee is grumpy, keep it under 45 minutes" />
            <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
              {NOTES.map((note) => (
                <Chip
                  key={note}
                  label={note}
                  onPress={() => setNotes((current) => (current.includes(note) ? current.replace(note, "").trim() : `${current} ${note}`.trim()))}
                />
              ))}
            </View>
          </Card>

          <Card style={{ gap: 10 }}>
            <AppText variant="label">Inputs</AppText>
            <InputRow label="Split" value={`${profile.daysPerWeek} days · ${profile.sessionMinutes} min`} />
            <InputRow label="Goal" value={profile.goal.replace(/_/g, " ")} />
            <InputRow label="Equipment" value={profile.equipment.join(", ")} />
            <InputRow label="Injuries" value={profile.injuries.length ? profile.injuries.join(", ") : "none"} />
          </Card>

          <Button label="Build my block" onPress={run} size="lg" />
          <AppText variant="caption" style={{ fontSize: 10.5 }}>
            Runs entirely on this phone. The planner reads your split, session length, equipment and painful areas.
          </AppText>
        </>
      ) : null}

      {status === "working" ? (
        <Card style={{ gap: 18, alignItems: "center", paddingVertical: 34 }}>
          <ActivityIndicator color={palette.ember} size="large" />
          <View style={{ alignItems: "center", gap: 6 }}>
            <AppText variant="h2">Building your block</AppText>
            <AppText variant="caption">{STAGES[stage]}</AppText>
          </View>
          <View style={{ width: "100%", gap: 8 }}>
            {STAGES.map((label, index) => (
              <View key={label} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <MaterialCommunityIcons
                  name={index < stage ? "check-circle" : index === stage ? "progress-clock" : "circle-outline"}
                  size={14}
                  color={index < stage ? palette.mint : index === stage ? palette.ember : palette.textMuted}
                />
                <AppText variant="caption" color={index <= stage ? palette.textDim : palette.textMuted}>
                  {label}
                </AppText>
              </View>
            ))}
          </View>
        </Card>
      ) : null}

      {status === "done" && preview ? (
        <>
          <Card accent style={{ gap: 10 }}>
            <AppText variant="label" color={palette.ember}>
              Preview · On-device coach
            </AppText>
            <AppText variant="h1" style={{ fontSize: 28 }}>
              {preview.name}
            </AppText>
            <AppText variant="body" style={{ fontSize: 13 }}>
              {preview.rationale}
            </AppText>
            {message ? (
              <AppText variant="caption" color={palette.amber}>
                {message}
              </AppText>
            ) : null}
          </Card>

          {preview.days.map((day) => (
            <Card key={day.id} style={{ gap: 8 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <AppText variant="h3">{day.label}</AppText>
                <AppText variant="label">{day.estimatedMinutes} min</AppText>
              </View>
              <AppText variant="caption">{day.focus}</AppText>
              <View style={{ gap: 4, marginTop: 4 }}>
                {day.exercises.map((exercise) => (
                  <AppText key={exercise.exerciseId} variant="body" style={{ fontSize: 12.5 }} numberOfLines={1}>
                    · {getExercise(exercise.exerciseId)?.name ?? exercise.exerciseId} — {exercise.sets} × {exercise.reps} @ {exercise.rpe}
                  </AppText>
                ))}
              </View>
            </Card>
          ))}

          <Button label="Save and activate" onPress={save} size="lg" />
          <Button label="Regenerate" variant="secondary" onPress={run} />
        </>
      ) : null}
    </Screen>
  );
}

function InputRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
      <AppText variant="caption" style={{ textTransform: "uppercase", letterSpacing: 0.8 }}>
        {label}
      </AppText>
      <AppText variant="body" color={palette.text} style={{ fontSize: 12.5, flex: 1, textAlign: "right" }} numberOfLines={2}>
        {value}
      </AppText>
    </View>
  );
}
