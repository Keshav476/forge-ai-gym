import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/text";
import { Button, Card, Divider } from "@/components/ui/primitives";
import { Field } from "@/components/ui/form";
import { Sheet } from "@/components/ui/sheet";
import { palette, radius } from "@/lib/design/tokens";
import { useAppStore } from "@/lib/store/useAppStore";
import { useMeasurements } from "@/lib/store/selectors";
import { formatRelative } from "@/lib/utils/format";

const FIELDS = [
  { key: "weightKg", label: "Weight", unit: "kg" },
  { key: "waistCm", label: "Waist", unit: "cm" },
  { key: "chestCm", label: "Chest", unit: "cm" },
  { key: "armCm", label: "Arm", unit: "cm" },
  { key: "thighCm", label: "Thigh", unit: "cm" },
  { key: "hipsCm", label: "Hips", unit: "cm" },
] as const;

type FieldKey = (typeof FIELDS)[number]["key"];

export function MeasurementsCard({ compact = false }: { compact?: boolean }) {
  const measurements = useMeasurements();
  const logMeasurements = useAppStore((state) => state.logMeasurements);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Record<FieldKey, string>>({
    weightKg: "",
    waistCm: "",
    chestCm: "",
    armCm: "",
    thighCm: "",
    hipsCm: "",
  });

  const sorted = [...measurements].sort((a, b) => b.at - a.at);
  const latest = sorted[0];
  const previous = sorted[1];
  const fields = compact ? FIELDS.slice(0, 4) : FIELDS;

  const openSheet = () => {
    setDraft({
      weightKg: latest?.weightKg ? String(latest.weightKg) : "",
      waistCm: latest?.waistCm ? String(latest.waistCm) : "",
      chestCm: latest?.chestCm ? String(latest.chestCm) : "",
      armCm: latest?.armCm ? String(latest.armCm) : "",
      thighCm: latest?.thighCm ? String(latest.thighCm) : "",
      hipsCm: latest?.hipsCm ? String(latest.hipsCm) : "",
    });
    setOpen(true);
  };

  const save = () => {
    const payload: Partial<Record<FieldKey, number>> = {};
    for (const field of FIELDS) {
      const value = Number.parseFloat(draft[field.key].replace(",", "."));
      if (Number.isFinite(value) && value > 0) payload[field.key] = value;
    }
    if (Object.keys(payload).length === 0) return;
    logMeasurements(payload);
    setOpen(false);
  };

  return (
    <>
      <Card style={{ gap: 12 }}>
        <View style={styles.header}>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="bodyStrong">Tape measurements</AppText>
            <AppText variant="caption">
              {latest ? `Last logged ${formatRelative(latest.at)}` : "Track the trend, not a single number."}
            </AppText>
          </View>
          <Pressable onPress={openSheet} style={styles.logBtn}>
            <MaterialCommunityIcons name="plus" size={13} color={palette.ember} />
            <AppText variant="label" color={palette.ember} style={{ fontSize: 8 }}>
              Log
            </AppText>
          </Pressable>
        </View>

        <View style={styles.grid}>
          {fields.map((field) => {
            const value = latest?.[field.key];
            const prior = previous?.[field.key];
            const delta = value != null && prior != null ? value - prior : null;
            return (
              <View key={field.key} style={styles.cell}>
                <AppText variant="label" style={{ fontSize: 8 }}>
                  {field.label}
                </AppText>
                <View style={{ flexDirection: "row", alignItems: "baseline", gap: 3 }}>
                  <AppText variant="metricSmall" style={{ fontSize: 17 }}>
                    {value != null ? value.toFixed(1) : "—"}
                  </AppText>
                  <AppText variant="caption" style={{ fontSize: 9 }}>
                    {field.unit}
                  </AppText>
                </View>
                {delta != null && Math.abs(delta) >= 0.1 ? (
                  <AppText
                    variant="caption"
                    color={delta > 0 ? palette.amber : palette.mint}
                    style={{ fontSize: 8.5 }}
                  >
                    {delta > 0 ? "+" : ""}
                    {delta.toFixed(1)} since last
                  </AppText>
                ) : null}
              </View>
            );
          })}
        </View>

        {!latest ? (
          <>
            <Divider />
            <AppText variant="caption">
              Waist and arm trends are often more useful than the scale. Log every two weeks, same time of day.
            </AppText>
          </>
        ) : null}
      </Card>

      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Log measurements"
        subtitle="Leave blank anything you did not measure."
      >
        {FIELDS.map((field) => (
          <Field
            key={field.key}
            label={`${field.label} (${field.unit})`}
            value={draft[field.key]}
            onChangeText={(value) => setDraft((current) => ({ ...current, [field.key]: value }))}
            keyboardType="decimal-pad"
            placeholder="—"
          />
        ))}
        <Button label="Save measurements" size="lg" onPress={save} />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  logBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    borderWidth: 1,
    borderColor: "rgba(255,90,31,0.35)",
    backgroundColor: "rgba(255,90,31,0.08)",
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  cell: {
    flexBasis: "30%",
    flexGrow: 1,
    minWidth: 82,
    gap: 2,
    backgroundColor: "rgba(255,255,255,0.025)",
    borderRadius: radius.sm,
    paddingHorizontal: 9,
    paddingVertical: 8,
  },
});
