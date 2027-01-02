import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type { ComponentProps } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/text";
import { palette, radius } from "@/lib/design/tokens";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

export function GlanceTile({
  label,
  value,
  target,
  color,
  icon,
  progress,
  onPress,
  action,
}: {
  label: string;
  value: string;
  target?: string;
  color: string;
  icon: IconName;
  progress?: number;
  onPress?: () => void;
  action?: string;
}) {
  const ratio = Math.max(0, Math.min(1, progress ?? 0));
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        { borderColor: `${color}55`, backgroundColor: `${color}12` },
        pressed && { opacity: 0.78 },
      ]}
    >
      <LinearGradient
        colors={[`${color}24`, "transparent"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.top}>
        <View style={[styles.icon, { backgroundColor: `${color}22` }]}>
          <MaterialCommunityIcons name={icon} size={14} color={color} />
        </View>
        <AppText variant="label" color={color} style={styles.label} numberOfLines={1}>
          {label}
        </AppText>
        {action ? (
          <View style={[styles.action, { borderColor: `${color}55` }]}>
            <AppText variant="label" color={color} style={{ fontSize: 8 }}>
              {action}
            </AppText>
          </View>
        ) : null}
      </View>
      <View style={styles.valueRow}>
        <AppText variant="metric" style={styles.value} numberOfLines={1}>
          {value}
        </AppText>
      </View>
      {target ? (
        <AppText variant="caption" color={palette.textDim} style={styles.target} numberOfLines={1}>
          {target}
        </AppText>
      ) : null}
      {typeof progress === "number" ? (
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${Math.max(3, ratio * 100)}%`, backgroundColor: color }]} />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexBasis: "48%",
    flexGrow: 1,
    minHeight: 112,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: 12,
    gap: 4,
    overflow: "hidden",
  },
  top: { flexDirection: "row", alignItems: "center", gap: 6 },
  icon: { width: 24, height: 24, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  label: { flex: 1, fontSize: 8.5, letterSpacing: 0.8 },
  action: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 6, paddingVertical: 2 },
  valueRow: { flexDirection: "row", alignItems: "baseline", marginTop: 4 },
  value: { fontSize: 22, lineHeight: 25, letterSpacing: -0.6 },
  target: { fontSize: 10.5, lineHeight: 14 },
  track: { height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.08)", overflow: "hidden", marginTop: 4 },
  fill: { height: "100%", borderRadius: 2 },
});
