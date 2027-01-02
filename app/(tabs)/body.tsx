import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import type { MuscleKey } from "@shared/domain";

import { AppHeader } from "@/components/app-header";
import { BodyMap, FatigueLegend, SideToggle } from "@/components/body-map";
import { MeasurementsCard } from "@/components/measurements-card";
import { AppText } from "@/components/ui/text";
import { Button, Card, Divider } from "@/components/ui/primitives";
import { ProgressRing } from "@/components/ui/ring";
import { Screen, SectionHeader } from "@/components/ui/screen";
import { palette } from "@/lib/design/tokens";
import { fatigueSummaryLine } from "@/lib/domain/fatigue";
import { MUSCLES, type BodySlug, fatigueColor, fatigueLevel, fatigueText } from "@/lib/domain/muscles";
import { REHAB_PROTOCOLS } from "@/lib/data/rehab";
import { useAppStore } from "@/lib/store/useAppStore";
import { useFatigue, useWeeklyMuscleSets } from "@/lib/store/selectors";
import { formatHours, formatRelative } from "@/lib/utils/format";

export default function BodyScreen() {
  const router = useRouter();
  const [side, setSide] = useState<"front" | "back">("front");
  const [selected, setSelected] = useState<MuscleKey[]>([]);
  const { fatigue, readiness } = useFatigue();
  const weekly = useWeeklyMuscleSets(7);
  const rehab = useAppStore((state) => state.rehab);

  const list = Object.values(fatigue).sort((a, b) => b.fatigue - a.fatigue);
  const activeProtocol = rehab ? REHAB_PROTOCOLS.find((protocol) => protocol.id === rehab.protocolId) : null;
  const selectedMeta = selected.length ? MUSCLES[selected[0]] : null;

  return (
    <Screen glow>
      <AppHeader title="Body" eyebrow="Fatigue map" showRank={false} />

      <Card style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
        <ProgressRing progress={readiness.score / 100} size={96} stroke={8} colors={[palette.mint, palette.ember]}>
          <AppText variant="metricSmall" style={{ fontSize: 24 }}>
            {readiness.score}
          </AppText>
          <AppText variant="label" style={{ fontSize: 8 }}>
            {readiness.label}
          </AppText>
        </ProgressRing>
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="bodyStrong" style={{ fontSize: 13.5 }}>
            {fatigueSummaryLine(readiness)}
          </AppText>
          <AppText variant="caption">
            Systemic load {readiness.systemic}% · {readiness.ready.length} muscle groups ready to train
          </AppText>
        </View>
      </Card>

      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <AppText variant="label">Tap a muscle group</AppText>
          <SideToggle side={side} onChange={setSide} />
        </View>
        <BodyMap fatigue={fatigue} side={side} onSelect={(muscles) => setSelected(muscles)} />
        <FatigueLegend />
      </Card>

      {selectedMeta ? (
        <Card accent style={{ gap: 8 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <AppText variant="h3">{selectedMeta.label}</AppText>
            <Pressable onPress={() => setSelected([])} hitSlop={8}>
              <MaterialCommunityIcons name="close" size={16} color={palette.textMuted} />
            </Pressable>
          </View>
          <View style={{ flexDirection: "row", gap: 18 }}>
            <Stat label="Fatigue" value={`${Math.round(fatigue[selectedMeta.key].fatigue)}%`} color={fatigueColor(fatigue[selectedMeta.key].fatigue)} />
            <Stat label="Recovered in" value={formatHours(fatigue[selectedMeta.key].hoursToReady)} />
            <Stat label="Sets / 7d" value={`${Math.round(weekly[selectedMeta.key] ?? 0)}`} />
          </View>
          <AppText variant="caption">
            Last trained {formatRelative(fatigue[selectedMeta.key].lastTrainedAt)}. Status: {fatigueText(fatigue[selectedMeta.key].fatigue)}.
            {fatigue[selectedMeta.key].fatigue < 25
              ? " Cleared for a hard session."
              : " Keep this group out of your next hard session."}
          </AppText>
        </Card>
      ) : null}

      <SectionHeader title="Muscle load" eyebrow="Sorted by fatigue" />
      <Card padded={false}>
        {list.map((muscle, index) => (
          <View key={muscle.muscle}>
            {index > 0 ? <Divider /> : null}
            <Pressable
              onPress={() => setSelected([muscle.muscle])}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
            >
              <View style={{ width: 96, gap: 1 }}>
                <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
                  {MUSCLES[muscle.muscle].label}
                </AppText>
                <AppText variant="caption" style={{ fontSize: 10 }}>
                  {fatigueText(muscle.fatigue)}
                </AppText>
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <View style={styles.track}>
                  <View
                    style={{
                      height: "100%",
                      width: `${Math.max(2, muscle.fatigue)}%`,
                      backgroundColor: fatigueColor(muscle.fatigue),
                      borderRadius: 3,
                    }}
                  />
                </View>
                <AppText variant="caption" style={{ fontSize: 9.5 }}>
                  {Math.round(weekly[muscle.muscle] ?? 0)} sets this week · {formatHours(muscle.hoursToReady)}
                </AppText>
              </View>
              <AppText variant="metricSmall" style={{ fontSize: 14, width: 42, textAlign: "right" }}>
                {Math.round(muscle.fatigue)}
              </AppText>
            </Pressable>
          </View>
        ))}
      </Card>

      <SectionHeader title="Measurements" eyebrow="Body trend" />
      <MeasurementsCard />

      <SectionHeader title="Rehab" eyebrow={activeProtocol ? "Active protocol" : "Protocols"} action="Open" onAction={() => router.push("/rehab")} />
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <MaterialCommunityIcons name="bandage" size={18} color={palette.ember} />
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong" style={{ fontSize: 13.5 }}>
              {activeProtocol ? activeProtocol.name : "Structured return-to-training"}
            </AppText>
            <AppText variant="caption">
              {activeProtocol
                ? `Phase ${(rehab?.phaseIndex ?? 0) + 1} of ${activeProtocol.phases.length} · ${activeProtocol.frequency}`
                : `${REHAB_PROTOCOLS.length} protocols with phased loading, pain rules and red flags.`}
            </AppText>
          </View>
        </View>
        <Button
          label={activeProtocol ? "Open protocol" : "Browse protocols"}
          variant="secondary"
          onPress={() => router.push(activeProtocol ? `/rehab/${activeProtocol.id}` : "/rehab")}
        />
      </Card>

      <AppText variant="caption" style={{ fontSize: 10.5, lineHeight: 15 }}>
        Fatigue is estimated from your logged sets, effort and each muscle's recovery half-life. It is a training guide, not a medical measurement.
        Pain that persists, sharp pain, or numbness needs a clinician.
      </AppText>
    </Screen>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={{ gap: 1 }}>
      <AppText variant="label" style={{ fontSize: 8.5 }}>
        {label}
      </AppText>
      <AppText variant="metricSmall" color={color} style={{ fontSize: 15 }}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12, paddingVertical: 11 },
  track: { height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.07)", overflow: "hidden" },
});
