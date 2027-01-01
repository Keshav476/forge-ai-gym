import { LinearGradient as ExpoGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";

import { palette, tierColors } from "@/lib/design/tokens";
import type { TierKey } from "@shared/domain";
import { AppText } from "@/components/ui/text";

export function ProgressRing({
  progress,
  size = 132,
  stroke = 9,
  colors = [palette.ember, palette.emberHot],
  track = "rgba(255,255,255,0.07)",
  children,
  cap = true,
}: {
  progress: number;
  size?: number;
  stroke?: number;
  colors?: [string, string];
  track?: string;
  children?: ReactNode;
  cap?: boolean;
}) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = circumference * clamped;

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="ringGradient" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors[0]} />
            <Stop offset="1" stopColor={colors[1]} />
          </LinearGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={track} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="url(#ringGradient)"
          strokeWidth={stroke}
          strokeLinecap={cap ? "round" : "butt"}
          fill="none"
          strokeDasharray={`${dash} ${circumference}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={{ alignItems: "center", justifyContent: "center" }}>{children}</View>
    </View>
  );
}

export function TierBadge({ tier, size = 64, showLabel = false }: { tier: TierKey; size?: number; showLabel?: boolean }) {
  const color = tierColors[tier] ?? tierColors.ember;
  const letter = tier.slice(0, 1).toUpperCase();
  return (
    <View style={{ alignItems: "center", gap: 6 }}>
      <ExpoGradient
        colors={[color.dim, "#0B0B0C"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: size,
          height: size,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: color.base,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <AppText
          style={{
            fontFamily: "BarlowCondensed_700Bold",
            fontSize: size * 0.5,
            lineHeight: size * 0.56,
            color: color.text,
          }}
        >
          {letter}
        </AppText>
        <View
          style={{
            position: "absolute",
            bottom: size * 0.13,
            width: size * 0.36,
            height: 2,
            backgroundColor: color.base,
            opacity: 0.8,
          }}
        />
      </ExpoGradient>
      {showLabel ? (
        <AppText variant="label" color={color.base}>
          {tier.toUpperCase()}
        </AppText>
      ) : null}
    </View>
  );
}
