import type { ReactNode } from "react";
import { StyleSheet, Text, type TextProps } from "react-native";

import { palette, type } from "@/lib/design/tokens";

export type TextVariant =
  | "display"
  | "h1"
  | "h2"
  | "h3"
  | "body"
  | "bodyStrong"
  | "label"
  | "metric"
  | "metricSmall"
  | "caption";

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
  align?: "left" | "center" | "right";
  children?: ReactNode;
}

const base = StyleSheet.create({
  display: type.display,
  h1: type.h1,
  h2: type.h2,
  h3: type.h3,
  body: type.body,
  bodyStrong: type.bodyStrong,
  label: type.label,
  metric: type.metric,
  metricSmall: type.metricSmall,
  caption: {
    fontFamily: type.label.fontFamily,
    fontSize: 11,
    lineHeight: 15,
    color: palette.textDim,
  },
});

export function AppText({ variant = "body", color, align, style, children, ...rest }: AppTextProps) {
  return (
    <Text
      {...rest}
      style={[base[variant], color ? { color } : null, align ? { textAlign: align } : null, style]}
    >
      {children}
    </Text>
  );
}

export const Label = ({ children, color }: { children: ReactNode; color?: string }) => (
  <AppText variant="label" color={color ?? palette.textMuted}>
    {children}
  </AppText>
);
