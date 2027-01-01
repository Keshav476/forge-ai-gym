import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { palette, radius, space } from "@/lib/design/tokens";
import { AppText } from "@/components/ui/text";

export function Sheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxHeight = "86%",
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  maxHeight?: string;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={[styles.sheet, { maxHeight: maxHeight as never, paddingBottom: Math.max(insets.bottom, 16) }]}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <View style={{ flex: 1, gap: 4 }}>
                <AppText variant="h2">{title}</AppText>
                {subtitle ? <AppText variant="caption">{subtitle}</AppText> : null}
              </View>
              <Pressable onPress={onClose} hitSlop={12} style={styles.close}>
                <AppText variant="label" color={palette.textDim}>
                  Close
                </AppText>
              </Pressable>
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ gap: space.md, paddingBottom: 8 }}
            >
              {children}
            </ScrollView>
            {footer ? <View style={{ paddingTop: space.sm }}>{footer}</View> : null}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

export function Stepper({
  value,
  onChange,
  step = 1,
  min = 0,
  max = 999,
  label,
  unit,
  precision = 0,
}: {
  value: number;
  onChange: (value: number) => void;
  step?: number;
  min?: number;
  max?: number;
  label?: string;
  unit?: string;
  precision?: number;
}) {
  const clamp = (next: number) => Math.min(max, Math.max(min, Number(next.toFixed(precision))));
  return (
    <View style={styles.stepper}>
      <Pressable
        onPress={() => onChange(clamp(value - step))}
        style={({ pressed }) => [styles.stepBtn, pressed && { opacity: 0.6 }]}
      >
        <AppText variant="h3" color={palette.textDim}>
          –
        </AppText>
      </Pressable>
      <View style={{ alignItems: "center", minWidth: 72 }}>
        {label ? <AppText variant="label">{label}</AppText> : null}
        <AppText variant="metricSmall" style={{ fontSize: 20 }}>
          {value.toFixed(precision)}
          {unit ? <AppText variant="label"> {unit}</AppText> : null}
        </AppText>
      </View>
      <Pressable
        onPress={() => onChange(clamp(value + step))}
        style={({ pressed }) => [styles.stepBtn, pressed && { opacity: 0.6 }]}
      >
        <AppText variant="h3" color={palette.textDim}>
          +
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  backdrop: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "rgba(0,0,0,0.68)" },
  sheet: {
    backgroundColor: palette.surfaceAlt,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderTopWidth: 1,
    borderColor: palette.hairlineStrong,
    paddingHorizontal: space.lg,
    paddingTop: 10,
    gap: space.md,
  },
  handle: { width: 42, height: 4, borderRadius: 2, backgroundColor: palette.hairlineStrong, alignSelf: "center" },
  header: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  close: { paddingVertical: 6, paddingHorizontal: 8 },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: palette.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.hairline,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  stepBtn: { width: 44, height: 40, alignItems: "center", justifyContent: "center" },
});
