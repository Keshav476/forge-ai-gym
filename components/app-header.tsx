import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { palette, fonts } from "@/lib/design/tokens";
import { tierColors } from "@/lib/design/tokens";
import { useStrength } from "@/lib/store/selectors";
import { AppText } from "@/components/ui/text";

export function Wordmark({ size = 22 }: { size?: number }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={{ width: size * 0.18, height: size * 0.9, backgroundColor: palette.ember, transform: [{ skewX: "-12deg" }] }} />
      <AppText
        style={{
          fontFamily: fonts.display,
          fontSize: size,
          lineHeight: size * 1.1,
          letterSpacing: 2.6,
          color: palette.text,
        }}
      >
        FORGE
      </AppText>
    </View>
  );
}

export function AppHeader({
  eyebrow,
  title,
  showRank = true,
  right,
}: {
  eyebrow?: string;
  title?: string;
  showRank?: boolean;
  right?: React.ReactNode;
}) {
  const router = useRouter();
  const strength = useStrength();
  const tier = tierColors[strength.tier] ?? tierColors.ember;

  return (
    <View style={styles.header}>
      <View style={{ flex: 1, gap: 2 }}>
        {title ? (
          <>
            {eyebrow ? <AppText variant="label">{eyebrow}</AppText> : null}
            <AppText variant="h1">{title}</AppText>
          </>
        ) : (
          <Wordmark />
        )}
      </View>
      {right}
      {showRank && strength.score > 0 ? (
        <Pressable onPress={() => router.push("/(tabs)/rank")} style={[styles.rankChip, { borderColor: tier.base }]}>
          <AppText variant="label" color={tier.base} style={{ fontSize: 9 }}>
            {strength.tier}
          </AppText>
          <AppText variant="metricSmall" style={{ fontSize: 15, color: tier.text }}>
            {strength.score}
          </AppText>
        </Pressable>
      ) : null}
      <Pressable
        onPress={() => router.push("/profile")}
        style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.6 }]}
        hitSlop={8}
      >
        <MaterialCommunityIcons name="account-outline" size={20} color={palette.textDim} />
      </Pressable>
    </View>
  );
}

export function BackHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  const router = useRouter();
  return (
    <View style={styles.backHeader}>
      <Pressable onPress={() => router.back()} hitSlop={10} style={styles.iconButton}>
        <MaterialCommunityIcons name="chevron-left" size={26} color={palette.text} />
      </Pressable>
      <AppText variant="h2" style={{ flex: 1 }} numberOfLines={1}>
        {title}
      </AppText>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 4 },
  rankChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: palette.hairline,
    backgroundColor: palette.surface,
  },
  backHeader: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 6 },
});
