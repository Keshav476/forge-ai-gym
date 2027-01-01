import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { palette, radius, space } from "@/lib/design/tokens";
import { AppText } from "@/components/ui/text";

export function Card({
  children,
  style,
  accent = false,
  ticks = false,
  padded = true,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  accent?: boolean;
  ticks?: boolean;
  padded?: boolean;
}) {
  return (
    <View style={[styles.card, accent && styles.cardAccent, padded && styles.cardPadded, style]}>
      {ticks ? (
        <View style={styles.ticks} pointerEvents="none">
          {Array.from({ length: 7 }).map((_, i) => (
            <View key={i} style={[styles.tick, i % 3 === 0 && styles.tickLong]} />
          ))}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  icon,
  disabled,
  loading,
  full,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  full?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        size === "sm" && styles.buttonSm,
        size === "lg" && styles.buttonLg,
        variant === "primary" && styles.buttonPrimary,
        variant === "secondary" && styles.buttonSecondary,
        variant === "ghost" && styles.buttonGhost,
        variant === "danger" && styles.buttonDanger,
        full && { alignSelf: "stretch" },
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.82 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === "primary" ? palette.black : palette.text} size="small" />
      ) : (
        <>
          {icon}
          <AppText
            variant={size === "sm" ? "label" : "bodyStrong"}
            color={
              variant === "primary"
                ? palette.black
                : variant === "danger"
                  ? palette.red
                  : variant === "ghost"
                    ? palette.textDim
                    : palette.text
            }
            style={{ letterSpacing: size === "sm" ? 1.2 : 0.2 }}
          >
            {label}
          </AppText>
        </>
      )}
    </Pressable>
  );
}

export function Chip({
  label,
  active,
  onPress,
  count,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  count?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.chip, active && styles.chipActive, pressed && { opacity: 0.7 }]}
    >
      <AppText variant="label" color={active ? palette.black : palette.textDim}>
        {label}
        {typeof count === "number" ? ` ${count}` : ""}
      </AppText>
    </Pressable>
  );
}

export function EmptyState({
  title,
  body,
  action,
  icon,
}: {
  title: string;
  body: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <View style={styles.empty}>
      {icon}
      <AppText variant="h3" align="center">
        {title}
      </AppText>
      <AppText variant="body" align="center" style={{ maxWidth: 300 }}>
        {body}
      </AppText>
      {action}
    </View>
  );
}

export function Badge({ label, color = palette.ember, bg = palette.emberGlow }: { label: string; color?: string; bg?: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <AppText variant="label" color={color} style={{ letterSpacing: 1 }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: palette.hairline,
    overflow: "hidden",
  },
  cardAccent: { borderLeftWidth: 2, borderLeftColor: palette.ember },
  cardPadded: { padding: space.lg },
  ticks: { position: "absolute", left: 6, top: 10, bottom: 10, justifyContent: "space-between" },
  tick: { width: 6, height: 1, backgroundColor: palette.hairlineStrong },
  tickLong: { width: 10, backgroundColor: palette.emberDim },
  divider: { height: 1, backgroundColor: palette.hairline, width: "100%" },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: radius.pill,
    minHeight: 46,
  },
  buttonSm: { paddingHorizontal: 12, paddingVertical: 8, minHeight: 34 },
  buttonLg: { paddingVertical: 16, minHeight: 54 },
  buttonPrimary: { backgroundColor: palette.ember },
  buttonSecondary: { backgroundColor: palette.elevated, borderWidth: 1, borderColor: palette.hairlineStrong },
  buttonGhost: { backgroundColor: "transparent" },
  buttonDanger: { backgroundColor: "rgba(255,77,77,0.12)", borderWidth: 1, borderColor: "rgba(255,77,77,0.4)" },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: palette.hairline,
    backgroundColor: palette.surface,
  },
  chipActive: { backgroundColor: palette.ember, borderColor: palette.ember },
  empty: { alignItems: "center", gap: 10, paddingVertical: 36, paddingHorizontal: 20 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, alignSelf: "flex-start" },
});
