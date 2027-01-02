import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { BackHeader } from "@/components/app-header";
import { AppText } from "@/components/ui/text";
import { Card, Divider } from "@/components/ui/primitives";
import { Field, SegmentedControl } from "@/components/ui/form";
import { Screen, SectionHeader } from "@/components/ui/screen";
import { palette, radius } from "@/lib/design/tokens";
import { estimate1RM } from "@/lib/domain/rank";
import {
  KG_PLATES,
  LB_PLATES,
  percentageTable,
  plateBreakdown,
  plateLabel,
  warmupSets,
} from "@/lib/domain/lifting";
import { useAppStore } from "@/lib/store/useAppStore";
import { formatWeight, fromDisplayWeight, toDisplayWeight } from "@/lib/utils/format";

type Mode = "1rm" | "plates" | "warmup";

const PLATE_COLOR: Record<number, string> = {
  45: palette.ember,
  35: palette.amber,
  25: palette.ember,
  20: palette.amber,
  15: palette.mint,
  10: palette.blue,
  5: palette.textDim,
  2.5: palette.violet,
  1.25: palette.violet,
};

export default function ToolsScreen() {
  const profile = useAppStore((state) => state.profile);
  const units = profile?.unitSystem ?? "metric";
  const unit = units === "imperial" ? "lb" : "kg";
  const [mode, setMode] = useState<Mode>("1rm");

  const [oneRmWeight, setOneRmWeight] = useState(units === "imperial" ? "225" : "100");
  const [oneRmReps, setOneRmReps] = useState("5");
  const [target, setTarget] = useState(units === "imperial" ? "225" : "100");
  const [barWeight, setBarWeight] = useState(units === "imperial" ? "45" : "20");
  const [workingWeight, setWorkingWeight] = useState(units === "imperial" ? "185" : "80");

  const parsedWeight = Number.parseFloat(oneRmWeight.replace(",", ".")) || 0;
  const parsedReps = Number.parseInt(oneRmReps, 10) || 1;
  const oneRmKg = estimate1RM(fromDisplayWeight(parsedWeight, units), parsedReps);
  const oneRmDisplay = toDisplayWeight(oneRmKg, units);
  const table = percentageTable(oneRmKg);

  const parsedTarget = Number.parseFloat(target.replace(",", ".")) || 0;
  const parsedBar = Number.parseFloat(barWeight.replace(",", ".")) || (units === "imperial" ? 45 : 20);
  const plateSet = units === "imperial" ? LB_PLATES : KG_PLATES;
  const plates = plateBreakdown(parsedTarget, parsedBar, plateSet);

  const workingKg = fromDisplayWeight(Number.parseFloat(workingWeight.replace(",", ".")) || 0, units);
  const ramp = warmupSets(workingKg, units === "imperial" ? fromDisplayWeight(45, units) : 20);
  const displayRamp = ramp.map((set) => {
    const display = toDisplayWeight(set.load, units);
    const rounded = units === "imperial" ? Math.round(display / 5) * 5 : Math.round(display / 2.5) * 2.5;
    return { ...set, display: rounded };
  });

  return (
    <Screen glow>
      <BackHeader title="Lifting tools" />
      <View style={{ gap: 4 }}>
        <AppText variant="label" color={palette.ember}>
          On-device · no subscription
        </AppText>
        <AppText variant="body">
          Quick math for the rack: estimate a one-rep max, load the bar, or build a warm-up ramp.
        </AppText>
      </View>

      <SegmentedControl
        options={[
          { value: "1rm" as const, label: "1RM" },
          { value: "plates" as const, label: "Plates" },
          { value: "warmup" as const, label: "Warm-up" },
        ]}
        value={mode}
        onChange={setMode}
      />

      {mode === "1rm" ? (
        <>
          <Card style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Field
                  label={`Weight (${unit})`}
                  value={oneRmWeight}
                  onChangeText={setOneRmWeight}
                  keyboardType="decimal-pad"
                  placeholder="100"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Field
                  label="Reps"
                  value={oneRmReps}
                  onChangeText={setOneRmReps}
                  keyboardType="number-pad"
                  placeholder="5"
                />
              </View>
            </View>
            <View style={styles.resultBox}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label" color={palette.ember}>
                  Estimated 1RM
                </AppText>
                <AppText variant="metric" style={{ fontSize: 38 }}>
                  {oneRmDisplay > 0 ? oneRmDisplay.toFixed(1) : "—"}
                  <AppText variant="bodyStrong" color={palette.textDim}> {unit}</AppText>
                </AppText>
              </View>
              <View style={styles.resultIcon}>
                <MaterialCommunityIcons name="trending-up" size={22} color={palette.ember} />
              </View>
            </View>
            <AppText variant="caption">
              Epley estimate from a set of {parsedReps || 1}. Use a clean set of 1–10 reps for the closest read.
            </AppText>
          </Card>

          <SectionHeader title="Percentage table" eyebrow="Training loads" />
          <Card padded={false}>
            {table.map((row, index) => (
              <View key={row.pct}>
                {index > 0 ? <Divider /> : null}
                <View style={styles.tableRow}>
                  <AppText variant="metricSmall" style={{ width: 52, fontSize: 15 }}>
                    {row.pct}%
                  </AppText>
                  <AppText variant="bodyStrong" style={{ flex: 1 }}>
                    {formatWeight(row.load, units)}
                  </AppText>
                  <AppText variant="caption" style={{ width: 70, textAlign: "right" }}>
                    {row.reps} reps
                  </AppText>
                </View>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {mode === "plates" ? (
        <>
          <Card style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Field
                  label={`Target (${unit})`}
                  value={target}
                  onChangeText={setTarget}
                  keyboardType="decimal-pad"
                  placeholder="100"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Field
                  label={`Bar (${unit})`}
                  value={barWeight}
                  onChangeText={setBarWeight}
                  keyboardType="decimal-pad"
                  placeholder="20"
                />
              </View>
            </View>

            <View style={styles.plateStage}>
              <View style={styles.barLine} />
              {plates.perSide.length > 0 ? (
                plates.perSide.map((plate, index) => (
                  <View
                    key={`${plate}-${index}`}
                    style={[
                      styles.plate,
                      {
                        height: Math.min(86, 30 + plate * 1.35),
                        backgroundColor: PLATE_COLOR[plate] ?? palette.textDim,
                      },
                    ]}
                  >
                    <AppText variant="label" color={palette.black} style={{ fontSize: 8 }}>
                      {plate}
                    </AppText>
                  </View>
                ))
              ) : (
                <AppText variant="caption">Empty bar</AppText>
              )}
              <View style={styles.barLine} />
            </View>

            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label">Per side</AppText>
                <AppText variant="bodyStrong">{plateLabel(plates.perSide)}</AppText>
              </View>
              <View style={{ alignItems: "flex-end", gap: 2 }}>
                <AppText variant="label">Closest load</AppText>
                <AppText variant="metricSmall" style={{ fontSize: 17 }}>
                  {plates.achievable} {unit}
                </AppText>
              </View>
            </View>

            {plates.leftover > 0.01 ? (
              <View style={styles.warning}>
                <MaterialCommunityIcons name="alert-outline" size={15} color={palette.amber} />
                <AppText variant="caption" color={palette.amber} style={{ flex: 1 }}>
                  {plates.leftover} {unit} per side cannot be made with the available plates. Closest load is {plates.achievable} {unit}.
                </AppText>
              </View>
            ) : null}
            <AppText variant="caption">
              Standard {units === "imperial" ? "lb" : "kg"} plates, one side of the bar. Change the bar weight for a trap bar or specialty bar.
            </AppText>
          </Card>

          <Card style={{ gap: 8 }}>
            <AppText variant="label">Plate set</AppText>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {plateSet.map((plate) => (
                <View key={plate} style={styles.plateChip}>
                  <View style={[styles.plateDot, { backgroundColor: PLATE_COLOR[plate] ?? palette.textDim }]} />
                  <AppText variant="caption" style={{ fontSize: 10.5 }}>
                    {plate} {unit}
                  </AppText>
                </View>
              ))}
            </View>
          </Card>
        </>
      ) : null}

      {mode === "warmup" ? (
        <>
          <Card style={{ gap: 12 }}>
            <Field
              label={`Working weight (${unit})`}
              value={workingWeight}
              onChangeText={setWorkingWeight}
              keyboardType="decimal-pad"
              placeholder="80"
            />
            <View style={styles.resultBox}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label" color={palette.mint}>
                  Ramp to
                </AppText>
                <AppText variant="metric" style={{ fontSize: 34 }}>
                  {workingWeight || "—"}
                  <AppText variant="bodyStrong" color={palette.textDim}> {unit}</AppText>
                </AppText>
              </View>
              <MaterialCommunityIcons name="stairs-up" size={26} color={palette.mint} />
            </View>
            <AppText variant="caption">
              Start with the empty bar, then add plates. Warm-ups are logged separately and never count toward working volume.
            </AppText>
          </Card>

          <SectionHeader title="Suggested ramp" eyebrow={`${displayRamp.length} sets`} />
          <Card padded={false}>
            {displayRamp.map((set, index) => (
              <View key={`${set.load}-${set.reps}-${index}`}>
                {index > 0 ? <Divider /> : null}
                <View style={styles.tableRow}>
                  <View style={[styles.rampDot, { backgroundColor: index === 0 ? palette.blue : palette.mint }]} />
                  <AppText variant="bodyStrong" style={{ flex: 1 }}>
                    {set.display} {unit}
                  </AppText>
                  <AppText variant="metricSmall" style={{ fontSize: 14 }}>
                    {set.reps} reps
                  </AppText>
                  <AppText variant="label" color={palette.textMuted} style={{ width: 56, textAlign: "right", fontSize: 8 }}>
                    {set.label}
                  </AppText>
                </View>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      <View style={styles.footer}>
        <MaterialCommunityIcons name="shield-check-outline" size={16} color={palette.mint} />
        <AppText variant="caption" style={{ flex: 1 }}>
          Estimates are guidance, not a max-out instruction. Leave reps in reserve and use a spotter for heavy attempts.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  resultBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(255,90,31,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,90,31,0.24)",
    borderRadius: radius.md,
    padding: 12,
  },
  resultIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "rgba(255,90,31,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  tableRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 10 },
  plateStage: {
    minHeight: 100,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    paddingVertical: 8,
  },
  barLine: { width: 18, height: 5, borderRadius: 2, backgroundColor: palette.textMuted },
  plate: {
    width: 22,
    borderRadius: 3,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.25)",
  },
  warning: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "rgba(255,176,32,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,176,32,0.24)",
    borderRadius: radius.sm,
    padding: 9,
  },
  plateChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: palette.hairline,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  plateDot: { width: 6, height: 6, borderRadius: 3 },
  rampDot: { width: 7, height: 7, borderRadius: 4 },
  footer: { flexDirection: "row", alignItems: "flex-start", gap: 8, paddingHorizontal: 2 },
});
