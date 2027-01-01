import { useMemo } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import Svg, { G, Path } from "react-native-svg";
import { bodyBack } from "react-native-body-highlighter/dist/assets/bodyBack";
import { bodyFront } from "react-native-body-highlighter/dist/assets/bodyFront";
import type { BodyPart } from "react-native-body-highlighter";

import type { MuscleKey } from "@shared/domain";

import { palette } from "@/lib/design/tokens";
import { MUSCLES, fatigueColor, type BodySlug } from "@/lib/domain/muscles";
import type { MuscleFatigue } from "@/lib/domain/fatigue";
import { AppText } from "@/components/ui/text";

const SLUGS: BodySlug[] = [
  "chest",
  "deltoids",
  "biceps",
  "triceps",
  "forearm",
  "abs",
  "obliques",
  "quadriceps",
  "hamstring",
  "gluteal",
  "calves",
  "adductors",
  "trapezius",
  "upper-back",
  "lower-back",
  "neck",
  "tibialis",
];

const slugFatigue = (
  slug: BodySlug,
  fatigue: Record<MuscleKey, MuscleFatigue>,
): { value: number; muscles: MuscleKey[] } => {
  const muscles = (Object.keys(MUSCLES) as MuscleKey[]).filter((key) => MUSCLES[key].slug === slug);
  if (muscles.length === 0) return { value: 0, muscles: [] };
  const value = Math.max(...muscles.map((muscle) => fatigue[muscle]?.fatigue ?? 0));
  return { value, muscles };
};

const fillFor = (slug: string | undefined, fatigue: Record<MuscleKey, MuscleFatigue>) => {
  if (!slug || !SLUGS.includes(slug as BodySlug)) return "#26262B";
  const { value } = slugFatigue(slug as BodySlug, fatigue);
  return value < 3 ? "#232327" : fatigueColor(value);
};

const pathsFor = (part: BodyPart) => [
  ...(part.path?.common ?? []),
  ...(part.path?.left ?? []),
  ...(part.path?.right ?? []),
];

export function BodyMap({
  fatigue,
  side,
  onSelect,
  scale = 1.32,
  height,
}: {
  fatigue: Record<MuscleKey, MuscleFatigue>;
  side: "front" | "back";
  onSelect?: (muscles: MuscleKey[], slug: BodySlug) => void;
  scale?: number;
  height?: number;
}) {
  const parts = useMemo(() => (side === "front" ? bodyFront : bodyBack), [side]);

  return (
    <View style={[styles.wrap, height ? { height } : null]}>
      <Svg
        viewBox={side === "front" ? "0 0 724 1448" : "724 0 724 1448"}
        width={200 * scale}
        height={400 * scale}
      >
        {parts.map((part) => {
          const slug = part.slug as BodySlug | undefined;
          const fill = fillFor(slug, fatigue);
          const canPress = Platform.OS !== "web" && Boolean(onSelect) && Boolean(slug);
          return (
            <G key={part.slug ?? "part"}>
              {pathsFor(part).map((d, index) => (
                <Path
                  key={`${part.slug ?? "part"}-${index}`}
                  d={d}
                  fill={fill}
                  stroke="#2A2A30"
                  strokeWidth={0.6}
                  onPress={
                    canPress
                      ? () => {
                          if (!slug || !onSelect) return;
                          const { muscles } = slugFatigue(slug, fatigue);
                          onSelect(muscles, slug);
                        }
                      : undefined
                  }
                />
              ))}
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

export function FatigueLegend() {
  const stops = [
    { label: "Ready", value: 10 },
    { label: "Light", value: 35 },
    { label: "Loaded", value: 60 },
    { label: "Hot", value: 78 },
    { label: "Max", value: 92 },
  ];
  return (
    <View style={styles.legend}>
      {stops.map((stop) => (
        <View key={stop.label} style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: fatigueColor(stop.value) }]} />
          <AppText variant="label" style={{ fontSize: 9 }}>
            {stop.label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

export function SideToggle({ side, onChange }: { side: "front" | "back"; onChange: (side: "front" | "back") => void }) {
  return (
    <View style={styles.toggle}>
      {(["front", "back"] as const).map((option) => (
        <Pressable
          key={option}
          onPress={() => onChange(option)}
          style={[styles.toggleItem, side === option && styles.toggleItemActive]}
        >
          <AppText variant="label" color={side === option ? palette.black : palette.textDim}>
            {option}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center", paddingVertical: 8 },
  legend: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 4 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 2 },
  toggle: {
    flexDirection: "row",
    backgroundColor: palette.surface,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: palette.hairline,
    padding: 3,
    alignSelf: "center",
  },
  toggleItem: { paddingHorizontal: 18, paddingVertical: 6, borderRadius: 999 },
  toggleItemActive: { backgroundColor: palette.ember },
});
