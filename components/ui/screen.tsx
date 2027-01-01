import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { palette } from "@/lib/design/tokens";
import { AppText } from "@/components/ui/text";

interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  glow?: boolean;
  padded?: boolean;
  edges?: Array<"top" | "bottom" | "left" | "right">;
  contentStyle?: ViewStyle;
  footer?: ReactNode;
}

export function Screen({
  children,
  scroll = true,
  glow = false,
  padded = true,
  edges = ["top", "left", "right"],
  contentStyle,
  footer,
}: ScreenProps) {
  const content = (
    <View style={[styles.content, padded && styles.padded, contentStyle]}>{children}</View>
  );
  const fixed = (
    <View style={[styles.fixed, padded && styles.padded, contentStyle]}>{children}</View>
  );

  return (
    <View style={styles.root}>
      {glow ? (
        <LinearGradient
          pointerEvents="none"
          colors={["rgba(255,90,31,0.16)", "rgba(255,90,31,0.03)", "transparent"]}
          locations={[0, 0.45, 1]}
          style={styles.glow}
        />
      ) : null}
      <SafeAreaView edges={edges} style={styles.safe}>
        {scroll ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {content}
          </ScrollView>
        ) : (
          fixed
        )}
      </SafeAreaView>
      {footer}
    </View>
  );
}

export function SectionHeader({
  title,
  eyebrow,
  action,
  onAction,
}: {
  title: string;
  eyebrow?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.section}>
      <View style={{ flex: 1 }}>
        {eyebrow ? (
          <AppText variant="label" color={palette.textMuted} style={{ marginBottom: 2 }}>
            {eyebrow}
          </AppText>
        ) : null}
        <AppText variant="h2">{title}</AppText>
      </View>
      {action ? (
        <AppText variant="label" color={palette.ember} onPress={onAction}>
          {action}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bg },
  safe: { flex: 1 },
  scrollContent: { paddingBottom: 120 },
  content: { gap: 18 },
  fixed: { flex: 1, gap: 18 },
  padded: { paddingHorizontal: 20, paddingTop: 8 },
  glow: { position: "absolute", top: -40, left: -40, right: -40, height: 280 },
  section: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 },
});
