import { Platform, TextStyle } from "react-native";

/**
 * Forge design tokens — industrial precision.
 * Dark-only: graphite floor, bone type, ember heat, mint recovery.
 */
export const palette = {
  bg: "#0A0A0B",
  bgDeep: "#060607",
  surface: "#121214",
  surfaceAlt: "#17171A",
  elevated: "#1D1D21",
  hairline: "rgba(255,255,255,0.08)",
  hairlineStrong: "rgba(255,255,255,0.16)",
  text: "#F2EFE9",
  textDim: "#A5A29B",
  textMuted: "#6F6D69",
  ember: "#FF5A1F",
  emberHot: "#FF8A3D",
  emberDim: "#8A3413",
  emberGlow: "rgba(255,90,31,0.16)",
  mint: "#6FE3C1",
  mintDim: "#1E4D43",
  amber: "#FFB020",
  red: "#FF4D4D",
  blue: "#7FA6FF",
  violet: "#C9A6FF",
  white: "#FFFFFF",
  black: "#000000",
} as const;

export const tierColors: Record<string, { base: string; dim: string; text: string }> = {
  ember: { base: "#8A6A55", dim: "#2A211B", text: "#E9D6C6" },
  iron: { base: "#7C8794", dim: "#22272D", text: "#DDE4EA" },
  bronze: { base: "#C07A45", dim: "#33231A", text: "#FFD7B8" },
  silver: { base: "#B9C2CB", dim: "#262B30", text: "#F2F6F9" },
  gold: { base: "#E0A93B", dim: "#33280F", text: "#FFE7B0" },
  platinum: { base: "#8FD3C7", dim: "#1B302D", text: "#D9FFF7" },
  diamond: { base: "#7FA6FF", dim: "#1B2440", text: "#DCE6FF" },
  titanium: { base: "#D8DCE3", dim: "#2A2C31", text: "#FFFFFF" },
  titan: { base: "#FF7A45", dim: "#331A0F", text: "#FFD9C6" },
  apex: { base: "#FFD34D", dim: "#33290A", text: "#FFF3C4" },
};

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 40,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const fonts = {
  display: "BarlowCondensed_700Bold",
  displayMedium: "BarlowCondensed_600SemiBold",
  body: "Inter_400Regular",
  bodyMedium: "Inter_500Medium",
  bodySemi: "Inter_600SemiBold",
  mono: "JetBrainsMono_500Medium",
  monoRegular: "JetBrainsMono_400Regular",
} as const;

/** Fallback stack used before fonts load (web preview, first frame). */
export const fallbackFont = Platform.select({ web: "system-ui", default: "sans-serif" });

export const type = {
  display: {
    fontFamily: fonts.display,
    fontSize: 44,
    lineHeight: 46,
    letterSpacing: 0.5,
    color: palette.text,
  } satisfies TextStyle,
  h1: {
    fontFamily: fonts.display,
    fontSize: 34,
    lineHeight: 36,
    letterSpacing: 0.4,
    color: palette.text,
  } satisfies TextStyle,
  h2: {
    fontFamily: fonts.display,
    fontSize: 24,
    lineHeight: 27,
    letterSpacing: 0.3,
    color: palette.text,
  } satisfies TextStyle,
  h3: {
    fontFamily: fonts.bodySemi,
    fontSize: 17,
    lineHeight: 22,
    color: palette.text,
  } satisfies TextStyle,
  body: {
    fontFamily: fonts.body,
    fontSize: 14.5,
    lineHeight: 21,
    color: palette.textDim,
  } satisfies TextStyle,
  bodyStrong: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14.5,
    lineHeight: 21,
    color: palette.text,
  } satisfies TextStyle,
  label: {
    fontFamily: fonts.mono,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: palette.textMuted,
  } satisfies TextStyle,
  metric: {
    fontFamily: fonts.mono,
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -0.5,
    color: palette.text,
  } satisfies TextStyle,
  metricSmall: {
    fontFamily: fonts.mono,
    fontSize: 15,
    lineHeight: 20,
    color: palette.text,
  } satisfies TextStyle,
};

export const shadows = {
  card: Platform.select({
    web: { boxShadow: "0 18px 40px rgba(0,0,0,0.35)" } as object,
    default: {
      shadowColor: "#000",
      shadowOpacity: 0.45,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 10 },
      elevation: 8,
    },
  }),
  ember: Platform.select({
    web: { boxShadow: "0 10px 30px rgba(255,90,31,0.35)" } as object,
    default: {
      shadowColor: palette.ember,
      shadowOpacity: 0.45,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 6 },
      elevation: 10,
    },
  }),
};
