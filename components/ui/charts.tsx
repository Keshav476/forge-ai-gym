import { StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";

import { palette } from "@/lib/design/tokens";
import { AppText } from "@/components/ui/text";

export function BarChart({
  values,
  labels,
  height = 96,
  color = palette.ember,
  track = "rgba(255,255,255,0.06)",
  highlightIndex,
  max,
}: {
  values: number[];
  labels?: string[];
  height?: number;
  color?: string;
  track?: string;
  highlightIndex?: number;
  max?: number;
}) {
  const peak = Math.max(max ?? 0, ...values, 1);
  return (
    <View style={{ gap: 8 }}>
      <View style={[styles.bars, { height }]}>
        {values.map((value, index) => {
          const ratio = Math.max(0.03, value / peak);
          const active = highlightIndex === index;
          return (
            <View key={index} style={styles.barColumn}>
              <View style={[styles.barTrack, { backgroundColor: track }]}>
                <View
                  style={{
                    position: "absolute",
                    bottom: 0,
                    left: 0,
                    right: 0,
                    height: `${ratio * 100}%`,
                    backgroundColor: active ? palette.emberHot : color,
                    opacity: active ? 1 : 0.72,
                    borderRadius: 3,
                  }}
                />
              </View>
            </View>
          );
        })}
      </View>
      {labels ? (
        <View style={styles.labels}>
          {labels.map((label, index) => (
            <AppText key={`${label}-${index}`} variant="label" align="center" style={{ flex: 1, fontSize: 8 }}>
              {label}
            </AppText>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const buildPath = (values: number[], width: number, height: number) => {
  if (values.length < 2) return { line: "", area: "" };
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = Math.max(max - min, 1);
  const step = width / (values.length - 1);
  const points = values.map((value, index) => {
    const x = index * step;
    const y = height - ((value - min) / span) * (height - 8) - 4;
    return [x, y] as const;
  });
  const line = points.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${width},${height} L0,${height} Z`;
  return { line, area };
};

export function Sparkline({
  values,
  width = 280,
  height = 72,
  color = palette.ember,
  fill = "rgba(255,90,31,0.18)",
  emptyLabel = "No history yet",
}: {
  values: number[];
  width?: number;
  height?: number;
  color?: string;
  fill?: string;
  emptyLabel?: string;
}) {
  if (values.length < 2) {
    return (
      <View style={{ height, justifyContent: "center" }}>
        <AppText variant="label">{emptyLabel}</AppText>
      </View>
    );
  }
  const { line, area } = buildPath(values, width, height);
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={fill} />
          <Stop offset="1" stopColor="transparent" />
        </LinearGradient>
      </Defs>
      <Path d={area} fill="url(#sparkFill)" />
      <Path d={line} stroke={color} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  bars: { flexDirection: "row", alignItems: "flex-end", gap: 6 },
  barColumn: { flex: 1, height: "100%", justifyContent: "flex-end" },
  barTrack: { flex: 1, borderRadius: 3, overflow: "hidden" },
  labels: { flexDirection: "row", gap: 6 },
});
