import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import { BackHeader } from "@/components/app-header";
import { AppText } from "@/components/ui/text";
import { Badge, Button, Card, Chip, Divider } from "@/components/ui/primitives";
import { Field } from "@/components/ui/form";
import { Sheet } from "@/components/ui/sheet";
import { Sparkline } from "@/components/ui/charts";
import { Screen, SectionHeader } from "@/components/ui/screen";
import { palette } from "@/lib/design/tokens";
import { REHAB_PROTOCOLS } from "@/lib/data/rehab";
import { useAppStore } from "@/lib/store/useAppStore";

export default function RehabDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const protocol = REHAB_PROTOCOLS.find((item) => item.id === id);
  const rehab = useAppStore((state) => state.rehab);
  const startRehab = useAppStore((state) => state.startRehab);
  const setRehabPhase = useAppStore((state) => state.setRehabPhase);
  const logRehabPain = useAppStore((state) => state.logRehabPain);
  const toggleRehabItem = useAppStore((state) => state.toggleRehabItem);
  const endRehab = useAppStore((state) => state.endRehab);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [pain, setPain] = useState<number | null>(null);
  const [note, setNote] = useState("");

  if (!protocol) {
    return (
      <Screen>
        <BackHeader title="Rehab" />
        <AppText variant="body">Protocol not found.</AppText>
      </Screen>
    );
  }

  const active = rehab?.protocolId === protocol.id ? rehab : null;
  const phaseIndex = active?.phaseIndex ?? 0;
  const painLog = active?.pain ?? [];
  const latestPain = painLog[painLog.length - 1];

  const savePain = () => {
    if (pain === null) return;
    logRehabPain(pain, note.trim() || undefined);
    setSheetOpen(false);
    setPain(null);
    setNote("");
  };

  return (
    <Screen glow>
      <BackHeader title="Protocol" />

      <View style={{ gap: 6 }}>
        <AppText variant="label" color={palette.ember}>
          {protocol.area}
        </AppText>
        <AppText variant="h1">{protocol.name}</AppText>
        <AppText variant="caption">
          {protocol.typicalWeeks} · {protocol.frequency} · {protocol.phases.length} phases
        </AppText>
      </View>

      <Card style={{ gap: 10 }}>
        <AppText variant="body" style={{ fontSize: 13.5 }}>
          {protocol.summary}
        </AppText>
        {active ? (
          <>
            <Divider />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <AppText variant="label" color={palette.mint}>
                Active · phase {phaseIndex + 1} of {protocol.phases.length}
              </AppText>
              <View style={{ flex: 1 }} />
              <AppText
                variant="caption"
                color={palette.textMuted}
                onPress={() =>
                  Alert.alert("End protocol?", "Your pain log will be cleared.", [
                    { text: "Cancel", style: "cancel" },
                    { text: "End", style: "destructive", onPress: () => { endRehab(); router.back(); } },
                  ])
                }
              >
                End
              </AppText>
            </View>
          </>
        ) : (
          <Button label="Start this protocol" onPress={() => startRehab(protocol.id)} />
        )}
      </Card>

      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <AppText variant="label">Pain check-in</AppText>
          <AppText variant="caption">{painLog.length} entries</AppText>
        </View>
        {latestPain ? (
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
            <AppText variant="metricSmall" style={{ fontSize: 30 }} color={latestPain.score <= 3 ? palette.mint : latestPain.score <= 5 ? palette.amber : palette.red}>
              {latestPain.score}
            </AppText>
            <AppText variant="caption" style={{ flex: 1 }}>
              /10 latest. Log pain during the session and 24 h after. Progress the phase only when pain stays ≤3 and settles within a day.
            </AppText>
          </View>
        ) : (
          <AppText variant="caption">
            Rate pain 0–10 before and after each session. A rising trend over three sessions means back off a phase.
          </AppText>
        )}
        {painLog.length > 1 ? (
          <Sparkline values={painLog.map((entry) => entry.score)} width={300} height={54} color={palette.amber} fill="rgba(255,176,32,0.16)" />
        ) : null}
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Button
            label="Log pain"
            variant="secondary"
            onPress={() => {
              if (!active) startRehab(protocol.id);
              setSheetOpen(true);
            }}
            style={{ flex: 1 }}
          />
          {active && phaseIndex < protocol.phases.length - 1 ? (
            <Button
              label="Next phase"
              variant="ghost"
              style={{ flex: 1 }}
              onPress={() => {
                if ((latestPain?.score ?? 0) > 4) {
                  Alert.alert("Pain is still high", "Stay in this phase until pain stays at 3 or below for a week.");
                  return;
                }
                setRehabPhase(phaseIndex + 1);
              }}
            />
          ) : null}
        </View>
      </Card>

      <SectionHeader title="Phases" eyebrow={active ? `Currently phase ${phaseIndex + 1}` : `${protocol.phases.length} phases`} />
      <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
        {protocol.phases.map((phase, index) => (
          <Chip
            key={phase.id}
            label={`${index + 1}`}
            active={index === phaseIndex}
            onPress={() => (active ? setRehabPhase(index) : startRehab(protocol.id))}
          />
        ))}
      </View>

      {protocol.phases.map((phase, index) => {
        const current = Boolean(active) && index === phaseIndex;
        return (
          <Card key={phase.id} style={{ gap: 10, borderColor: current ? "rgba(255,90,31,0.35)" : palette.hairline }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <AppText variant="h3" style={{ flex: 1 }}>
                {phase.name}
              </AppText>
              {current ? <Badge label="current" /> : null}
            </View>
            <AppText variant="caption">{phase.weeks}</AppText>

            <View style={{ gap: 4 }}>
              {phase.goals.map((goal) => (
                <View key={goal} style={{ flexDirection: "row", gap: 6 }}>
                  <AppText variant="caption" color={palette.ember}>
                    ·
                  </AppText>
                  <AppText variant="caption" style={{ flex: 1, lineHeight: 16 }}>
                    {goal}
                  </AppText>
                </View>
              ))}
            </View>

            <Divider />

            <View style={{ gap: 6 }}>
              {phase.exercises.map((exercise) => {
                const key = `${phase.id}:${exercise.name}`;
                const done = Boolean(active?.completed[key]);
                return (
                  <Pressable
                    key={key}
                    onPress={() => (active ? toggleRehabItem(key) : startRehab(protocol.id))}
                    style={({ pressed }) => [styles.item, done && styles.itemDone, pressed && { opacity: 0.75 }]}
                  >
                    <MaterialCommunityIcons
                      name={done ? "checkbox-marked-circle" : "checkbox-blank-circle-outline"}
                      size={17}
                      color={done ? palette.mint : palette.textMuted}
                    />
                    <View style={{ flex: 1, gap: 1 }}>
                      <AppText variant="bodyStrong" style={{ fontSize: 12.5, textDecorationLine: done ? "line-through" : "none" }}>
                        {exercise.name}
                      </AppText>
                      <AppText variant="caption" style={{ fontSize: 10.5 }}>
                        {exercise.dose}
                        {exercise.note ? ` · ${exercise.note}` : ""}
                      </AppText>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <View style={{ gap: 3 }}>
              <AppText variant="label" style={{ fontSize: 8.5 }}>
                Move on when
              </AppText>
              {phase.criteria.map((criterion) => (
                <AppText key={criterion} variant="caption" style={{ fontSize: 10.5, lineHeight: 15 }}>
                  {criterion}
                </AppText>
              ))}
            </View>
          </Card>
        );
      })}

      <SectionHeader title="Return to training" eyebrow="Criteria" />
      <Card>
        <AppText variant="body" style={{ fontSize: 13 }}>
          {protocol.returnToTraining}
        </AppText>
      </Card>

      <Card style={{ gap: 8, borderColor: "rgba(255,77,77,0.3)" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <MaterialCommunityIcons name="alert-outline" size={16} color={palette.red} />
          <AppText variant="bodyStrong" style={{ fontSize: 13 }} color={palette.red}>
            Stop and get assessed
          </AppText>
        </View>
        {protocol.redFlags.map((flag) => (
          <AppText key={flag} variant="caption" style={{ lineHeight: 16 }}>
            · {flag}
          </AppText>
        ))}
      </Card>

      <Sheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Pain check-in"
        subtitle="0 is none, 10 is the worst imaginable. Rate what you feel during the session and the next morning."
        footer={<Button label="Save check-in" onPress={savePain} disabled={pain === null} />}
      >
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {Array.from({ length: 11 }).map((_, score) => (
            <Pressable
              key={score}
              onPress={() => setPain(score)}
              style={[
                styles.painCell,
                pain === score && {
                  borderColor: score <= 3 ? palette.mint : score <= 6 ? palette.amber : palette.red,
                  backgroundColor: "rgba(255,255,255,0.05)",
                },
              ]}
            >
              <AppText variant="metricSmall" style={{ fontSize: 15 }}>
                {score}
              </AppText>
            </Pressable>
          ))}
        </View>
        <Field label="Note (optional)" value={note} onChangeText={setNote} placeholder="Pain only at end range, settled overnight" maxLength={120} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.02)",
  },
  itemDone: { backgroundColor: "rgba(111,227,193,0.06)" },
  painCell: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: palette.hairline,
    backgroundColor: palette.surface,
  },
});
