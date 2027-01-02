import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/text";
import { Card, Divider } from "@/components/ui/primitives";
import { palette, radius } from "@/lib/design/tokens";
import {
  CAFFEINE_LIMIT_MG,
  SUPPLEMENTS,
  caffeinePct,
  hydrationPct,
  supplementTaken,
  waterGoalMl,
} from "@/lib/domain/wellness";
import { useAppStore } from "@/lib/store/useAppStore";
import { useDailyLog } from "@/lib/store/selectors";

export function WellnessCard({ date, compact = false }: { date: string; compact?: boolean }) {
  const profile = useAppStore((state) => state.profile);
  const addWater = useAppStore((state) => state.addWater);
  const patchDailyLog = useAppStore((state) => state.patchDailyLog);
  const toggleSupplement = useAppStore((state) => state.toggleSupplement);
  const log = useDailyLog(date);
  const goal = waterGoalMl(profile?.weightKg ?? 75);
  const water = hydrationPct(log.waterMl, profile?.weightKg ?? 75);
  const caffeine = caffeinePct(log.caffeineMg);

  return (
    <Card style={{ gap: 12 }}>
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: "rgba(90,169,255,0.14)" }]}>
          <MaterialCommunityIcons name="water-outline" size={17} color={palette.blue} />
        </View>
        <View style={{ flex: 1, gap: 5 }}>
          <View style={styles.between}>
            <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
              Water
            </AppText>
            <AppText variant="label" color={palette.textDim} style={{ fontSize: 8.5 }}>
              {Math.round(log.waterMl)} / {goal} ml
            </AppText>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.min(100, water * 100)}%`, backgroundColor: palette.blue }]} />
          </View>
        </View>
        <View style={styles.quick}>
          <Pressable onPress={() => addWater(date, 250)} style={styles.quickBtn}>
            <AppText variant="label" color={palette.blue} style={{ fontSize: 8 }}>
              +250
            </AppText>
          </Pressable>
          <Pressable onPress={() => addWater(date, 500)} style={styles.quickBtn}>
            <AppText variant="label" color={palette.blue} style={{ fontSize: 8 }}>
              +500
            </AppText>
          </Pressable>
        </View>
      </View>

      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: "rgba(255,176,32,0.12)" }]}>
          <MaterialCommunityIcons name="coffee-outline" size={17} color={palette.amber} />
        </View>
        <View style={{ flex: 1, gap: 5 }}>
          <View style={styles.between}>
            <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
              Caffeine
            </AppText>
            <AppText variant="label" color={log.caffeineMg > CAFFEINE_LIMIT_MG ? palette.amber : palette.textDim} style={{ fontSize: 8.5 }}>
              {Math.round(log.caffeineMg)} / {CAFFEINE_LIMIT_MG} mg
            </AppText>
          </View>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                {
                  width: `${Math.min(100, caffeine * 100)}%`,
                  backgroundColor: log.caffeineMg > CAFFEINE_LIMIT_MG ? palette.red : palette.amber,
                },
              ]}
            />
          </View>
        </View>
        <View style={styles.quick}>
          <Pressable onPress={() => patchDailyLog(date, { caffeineMg: Math.min(1000, log.caffeineMg + 80) })} style={styles.quickBtn}>
            <AppText variant="label" color={palette.amber} style={{ fontSize: 8 }}>
              +80
            </AppText>
          </Pressable>
          <Pressable onPress={() => patchDailyLog(date, { caffeineMg: 0 })} style={styles.quickBtn}>
            <AppText variant="label" color={palette.textMuted} style={{ fontSize: 8 }}>
              reset
            </AppText>
          </Pressable>
        </View>
      </View>

      {!compact ? (
        <>
          <Divider />
          <View style={{ gap: 2 }}>
            {SUPPLEMENTS.map((supplement, index) => {
              const taken = supplementTaken(log, supplement.id);
              return (
                <View key={supplement.id}>
                  {index > 0 ? <Divider /> : null}
                  <Pressable
                    onPress={() => toggleSupplement(date, supplement.id)}
                    style={({ pressed }) => [styles.supplement, pressed && { opacity: 0.7 }]}
                  >
                    <View style={[styles.check, taken && styles.checkOn]}>
                      {taken ? <MaterialCommunityIcons name="check" size={12} color={palette.black} /> : null}
                    </View>
                    <View style={{ flex: 1, gap: 1 }}>
                      <AppText variant="bodyStrong" style={{ fontSize: 12.5 }}>
                        {supplement.label}
                      </AppText>
                      <AppText variant="caption" style={{ fontSize: 9.5 }} numberOfLines={1}>
                        {supplement.note}
                      </AppText>
                    </View>
                    <AppText variant="label" color={taken ? palette.mint : palette.textMuted} style={{ fontSize: 8.5 }}>
                      {supplement.dose}
                    </AppText>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  icon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  between: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  track: { height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.07)", overflow: "hidden" },
  fill: { height: "100%", borderRadius: 3 },
  quick: { flexDirection: "row", gap: 4 },
  quickBtn: {
    borderWidth: 1,
    borderColor: palette.hairline,
    borderRadius: radius.sm,
    paddingHorizontal: 5,
    paddingVertical: 5,
    minWidth: 32,
    alignItems: "center",
  },
  supplement: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  check: {
    width: 20,
    height: 20,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: palette.hairlineStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  checkOn: { backgroundColor: palette.mint, borderColor: palette.mint },
});
