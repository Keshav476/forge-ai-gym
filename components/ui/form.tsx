import type { ReactNode } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import { palette, radius, fonts } from "@/lib/design/tokens";
import { AppText } from "@/components/ui/text";

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = "default",
  suffix,
  maxLength,
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "number-pad" | "decimal-pad";
  suffix?: string;
  maxLength?: number;
  multiline?: boolean;
}) {
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="label">{label}</AppText>
      <View style={[styles.inputWrap, multiline ? styles.multilineWrap : null]}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={palette.textMuted}
          keyboardType={keyboardType}
          maxLength={maxLength}
          multiline={multiline}
          textAlignVertical={multiline ? "top" : "center"}
          style={[styles.input, multiline ? styles.multilineInput : null]}
          selectionColor={palette.ember}
        />
        {suffix ? (
          <AppText variant="label" color={palette.textMuted}>
            {suffix}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

export function OptionGrid<T extends string>({
  label,
  options,
  value,
  onChange,
  columns = 2,
}: {
  label?: string;
  options: Array<{ value: T; label: string; hint?: string }>;
  value: T | T[] | null;
  onChange: (value: T) => void;
  columns?: number;
}) {
  const selected = (option: T) => (Array.isArray(value) ? value.includes(option) : value === option);
  return (
    <View style={{ gap: 8 }}>
      {label ? <AppText variant="label">{label}</AppText> : null}
      <View style={styles.grid}>
        {options.map((option) => {
          const active = selected(option.value);
          return (
            <Pressable
              key={option.value}
              onPress={() => onChange(option.value)}
              style={({ pressed }) => [
                styles.option,
                { width: columns === 2 ? "48.5%" : columns === 3 ? "31.5%" : "100%" },
                active && styles.optionActive,
                pressed && { opacity: 0.75 },
              ]}
            >
              <AppText variant="bodyStrong" color={active ? palette.ember : palette.text} style={{ fontSize: 13.5 }}>
                {option.label}
              </AppText>
              {option.hint ? (
                <AppText variant="caption" style={{ fontSize: 10.5 }}>
                  {option.hint}
                </AppText>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.segmented}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <AppText variant="label" color={active ? palette.black : palette.textDim}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function StepBar({ step, total }: { step: number; total: number }) {
  return (
    <View style={styles.stepBar}>
      {Array.from({ length: total }).map((_, index) => (
        <View
          key={index}
          style={[
            styles.stepSegment,
            { backgroundColor: index <= step ? palette.ember : palette.hairline },
          ]}
        />
      ))}
    </View>
  );
}

export function InlineRow({ children }: { children: ReactNode }) {
  return <View style={styles.inline}>{children}</View>;
}

const styles = StyleSheet.create({
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.hairline,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    minHeight: 50,
  },
  input: {
    flex: 1,
    color: palette.text,
    fontFamily: fonts.body,
    fontSize: 16,
    paddingVertical: 12,
  },
  multilineWrap: { alignItems: "flex-start", minHeight: 92 },
  multilineInput: { minHeight: 76 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  option: {
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.hairline,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 2,
  },
  optionActive: { borderColor: palette.ember, backgroundColor: "rgba(255,90,31,0.10)" },
  segmented: {
    flexDirection: "row",
    backgroundColor: palette.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: palette.hairline,
    padding: 3,
    gap: 2,
  },
  segment: { flex: 1, paddingVertical: 8, alignItems: "center", borderRadius: radius.pill },
  segmentActive: { backgroundColor: palette.ember },
  stepBar: { flexDirection: "row", gap: 6 },
  stepSegment: { flex: 1, height: 3, borderRadius: 2 },
  inline: { flexDirection: "row", gap: 10, alignItems: "flex-end" },
});
