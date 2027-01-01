import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";

import { AppHeader } from "@/components/app-header";
import { AppText } from "@/components/ui/text";
import { Button, Card, Divider } from "@/components/ui/primitives";
import { Sparkline } from "@/components/ui/charts";
import { TierBadge } from "@/components/ui/ring";
import { Screen, SectionHeader } from "@/components/ui/screen";
import { palette, tierColors } from "@/lib/design/tokens";
import { LIFT_STANDARDS, TIERS, ageFactor, bodyweightFactor, tierForScore } from "@/lib/domain/rank";
import { useAppStore } from "@/lib/store/useAppStore";
import { useStrength } from "@/lib/store/selectors";
import { formatWeight } from "@/lib/utils/format";

export default function RankScreen() {
  const router = useRouter();
  const strength = useStrength();
  const profile = useAppStore((state) => state.profile);
  const tier = tierColors[strength.tier] ?? tierColors.ember;
  const activeIndex = TIERS.findIndex((item) => item.key === strength.tier);
  const next = TIERS[Math.min(activeIndex + 1, TIERS.length - 1)];
  const span = next.min - TIERS[activeIndex].min;
  const progress = strength.score > 0 ? Math.min(1, (strength.score - TIERS[activeIndex].min) / Math.max(span, 1)) : 0;

  return (
    <Screen glow>
      <AppHeader title="Rank" eyebrow="Strength rating" showRank={false} />

      <View style={{ alignItems: "center", gap: 10, paddingTop: 4 }}>
        <TierBadge tier={strength.tier} size={84} />
        <View style={{ alignItems: "center", gap: 0 }}>
          <AppText style={{ fontFamily: "BarlowCondensed_700Bold", fontSize: 76, lineHeight: 78, color: tier.text }}>
            {strength.score > 0 ? strength.score : "—"}
          </AppText>
          <AppText variant="label" color={tier.base}>
            {strength.tier.toUpperCase()} {strength.provisional ? "· PROVISIONAL" : ""}
          </AppText>
        </View>
        {strength.score > 0 && next.key !== strength.tier ? (
          <View style={{ width: "100%", gap: 6 }}>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${progress * 100}%`, backgroundColor: tier.base }]} />
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <AppText variant="caption">{TIERS[activeIndex].name}</AppText>
              <AppText variant="caption">
                {next.min - strength.score} points to {next.name}
              </AppText>
            </View>
          </View>
        ) : (
          <AppText variant="caption" align="center">
            Log three rankable lifts to leave the provisional rating behind.
          </AppText>
        )}
      </View>

      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <AppText variant="label">Rating history</AppText>
          <AppText variant="caption">{strength.history.length} snapshots</AppText>
        </View>
        <Sparkline values={strength.history.map((snapshot) => snapshot.score)} width={300} height={78} />
      </Card>

      <SectionHeader title="Lift ranks" eyebrow={`${strength.lifts.length} scored`} />
      {strength.lifts.length === 0 ? (
        <Card style={{ gap: 10 }}>
          <AppText variant="bodyStrong">No rankable sets yet</AppText>
          <AppText variant="caption">
            Squat, bench, deadlift, overhead press, row, pull-up, dip, push-up, front squat, incline bench, RDL and hip thrust all carry standards.
            Log a working set and the rating appears here.
          </AppText>
          <Button label="Browse rankable lifts" variant="secondary" onPress={() => router.push("/library?rankable=1")} />
        </Card>
      ) : (
        <View style={{ gap: 10 }}>
          {strength.lifts.map((lift) => {
            const liftTier = tierColors[lift.tier] ?? tierColors.ember;
            return (
              <Card key={lift.lift} style={{ gap: 8 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <View style={{ flex: 1, gap: 1 }}>
                    <AppText variant="bodyStrong" style={{ fontSize: 14 }}>
                      {lift.exerciseName}
                    </AppText>
                    <AppText variant="caption">
                      {formatWeight(lift.bestWeight, profile?.unitSystem ?? "metric")} × {lift.bestReps} · e1RM {formatWeight(lift.bestE1rm, profile?.unitSystem ?? "metric")} · {lift.ratio.toFixed(2)}× BW
                    </AppText>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <AppText variant="metricSmall" style={{ fontSize: 20, color: liftTier.text }}>
                      {lift.score}
                    </AppText>
                    <AppText variant="label" color={liftTier.base} style={{ fontSize: 8.5 }}>
                      {lift.tier}
                    </AppText>
                  </View>
                </View>
                <View style={styles.track}>
                  <View style={{ height: "100%", width: `${(lift.score / 1000) * 100}%`, backgroundColor: liftTier.base, borderRadius: 3 }} />
                </View>
                {lift.nextScore && lift.nextWeightKg ? (
                  <AppText variant="caption">
                    Next tier at an estimated 1RM of {formatWeight(lift.nextWeightKg, profile?.unitSystem ?? "metric")}
                    {LIFT_STANDARDS[lift.lift].addedLoad ? " added load" : ""}.
                  </AppText>
                ) : (
                  <AppText variant="caption">Top tier reached. Maintain it.</AppText>
                )}
              </Card>
            );
          })}
        </View>
      )}

      <SectionHeader title="The ladder" eyebrow="Nine tiers" />
      <Card padded={false}>
        {TIERS.map((item, index) => {
          const color = tierColors[item.key];
          const active = item.key === strength.tier && strength.score > 0;
          return (
            <View key={item.key}>
              {index > 0 ? <Divider /> : null}
              <View style={[styles.tierRow, active && { backgroundColor: "rgba(255,255,255,0.04)" }]}>
                <View style={[styles.tierSwatch, { backgroundColor: color.base }]} />
                <AppText variant="bodyStrong" style={{ flex: 1, fontSize: 13.5, color: active ? color.text : palette.text }}>
                  {item.name}
                </AppText>
                <AppText variant="label" color={active ? color.base : palette.textMuted}>
                  {item.min}–{item.max}
                </AppText>
                {active ? (
                  <AppText variant="label" color={color.base} style={{ marginLeft: 8 }}>
                    you
                  </AppText>
                ) : null}
              </View>
            </View>
          );
        })}
      </Card>

      <SectionHeader title="How the score works" eyebrow="Method" />
      <Card style={{ gap: 10 }}>
        <AppText variant="body" style={{ fontSize: 13 }}>
          Each set becomes an estimated 1RM (Epley, reps capped at 30), divided by your bodyweight, then adjusted for your age and bodyweight before being mapped onto per-lift curves anchored at novice, intermediate, advanced and elite.
        </AppText>
        <Divider />
        <View style={{ flexDirection: "row", gap: 18 }}>
          <Stat label="Age factor" value={`×${(1 / ageFactor(profile?.age ?? 28)).toFixed(2)}`} />
          <Stat label="Bodyweight factor" value={`×${bodyweightFactor(profile?.weightKg ?? 75).toFixed(2)}`} />
          <Stat label="Sex curve" value={profile?.sex === "female" ? "female" : "male"} />
        </View>
        <AppText variant="caption">
          Your overall rating weights the best five lifts (top three count fully). Ratings describe progress against a population, not medical capacity.
        </AppText>
      </Card>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 1 }}>
      <AppText variant="label" style={{ fontSize: 8.5 }}>
        {label}
      </AppText>
      <AppText variant="metricSmall" style={{ fontSize: 14 }}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.07)", overflow: "hidden" },
  fill: { height: "100%", borderRadius: 3 },
  tierRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 11 },
  tierSwatch: { width: 6, height: 18, borderRadius: 2 },
});
