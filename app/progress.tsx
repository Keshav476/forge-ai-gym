import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { BackHeader } from "@/components/app-header";
import { MeasurementsCard } from "@/components/measurements-card";
import { AppText } from "@/components/ui/text";
import { Button, Card, Chip, Divider } from "@/components/ui/primitives";
import { BarChart, Sparkline } from "@/components/ui/charts";
import { Field } from "@/components/ui/form";
import { Sheet } from "@/components/ui/sheet";
import { Screen, SectionHeader } from "@/components/ui/screen";
import { palette } from "@/lib/design/tokens";
import { useAppStore } from "@/lib/store/useAppStore";
import { useStrength, useTargets } from "@/lib/store/selectors";
import { formatShortDate, formatWeight, sessionSets, sessionVolume } from "@/lib/utils/format";
import { todayKey } from "@/lib/domain/nutrition";

const RANGES = [
  { value: "28", label: "4 weeks" },
  { value: "84", label: "12 weeks" },
  { value: "182", label: "6 months" },
] as const;

export default function ProgressScreen() {
  const router = useRouter();
  const [range, setRange] = useState<string>("84");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [weightInput, setWeightInput] = useState("");

  const sessions = useAppStore((state) => state.sessions);
  const foods = useAppStore((state) => state.foods);
  const profile = useAppStore((state) => state.profile);
  const rankHistory = useAppStore((state) => state.rankHistory);
  const weightLog = useAppStore((state) => state.weightLog);
  const logWeight = useAppStore((state) => state.logWeight);
  const strength = useStrength();
  const targets = useTargets();

  const days = Number(range);
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  const units = profile?.unitSystem ?? "metric";

  const finished = useMemo(
    () => sessions.filter((session) => session.finishedAt && session.finishedAt >= cutoff),
    [sessions, cutoff],
  );

  const weekly = useMemo(() => {
    const buckets = Array.from({ length: 8 }).map((_, index) => {
      const end = Date.now() - index * 7 * 24 * 60 * 60 * 1000;
      const start = end - 7 * 24 * 60 * 60 * 1000;
      const total = sessions
        .filter((session) => session.finishedAt && session.finishedAt >= start && session.finishedAt < end)
        .reduce((sum, session) => sum + sessionVolume(session), 0);
      return { total, label: index === 0 ? "now" : `-${index}w` };
    });
    return buckets.reverse();
  }, [sessions]);

  const trend = rankHistory.filter((snapshot) => snapshot.at >= cutoff).map((snapshot) => snapshot.score);
  const weights = weightLog.filter((entry) => entry.at >= cutoff);
  const weightDelta = weights.length > 1 ? weights[weights.length - 1].kg - weights[0].kg : 0;

  const adherence = useMemo(() => {
    const byDay = new Map<string, { kcal: number; protein: number }>();
    for (let index = 0; index < 7; index += 1) {
      const date = new Date(Date.now() - index * 24 * 60 * 60 * 1000);
      byDay.set(todayKey(date), { kcal: 0, protein: 0 });
    }
    for (const entry of foods) {
      const bucket = byDay.get(entry.date);
      if (!bucket) continue;
      bucket.kcal += entry.kcal;
      bucket.protein += entry.protein;
    }
    const logged = [...byDay.values()].filter((day) => day.kcal > 0);
    if (logged.length === 0 || !targets) return null;
    const avgKcal = logged.reduce((sum, day) => sum + day.kcal, 0) / logged.length;
    const avgProtein = logged.reduce((sum, day) => sum + day.protein, 0) / logged.length;
    return { days: logged.length, avgKcal, avgProtein };
  }, [foods, targets]);

  const totalVolume = finished.reduce((sum, session) => sum + sessionVolume(session), 0);
  const totalSets = finished.reduce((sum, session) => sum + sessionSets(session), 0);

  return (
    <Screen glow>
      <BackHeader title="Progress" />

      <View style={{ flexDirection: "row", gap: 6 }}>
        {RANGES.map((item) => (
          <Chip key={item.value} label={item.label} active={range === item.value} onPress={() => setRange(item.value)} />
        ))}
      </View>

      <View style={{ flexDirection: "row", gap: 8 }}>
        <Metric label="Sessions" value={`${finished.length}`} hint={`${(finished.length / (days / 7)).toFixed(1)} / week`} />
        <Metric label="Working sets" value={`${totalSets}`} hint="logged" />
        <Metric label="Volume" value={`${(totalVolume / 1000).toFixed(1)}t`} hint="tonnage" />
      </View>

      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
          <AppText variant="label">Strength rating</AppText>
          <AppText variant="metricSmall" style={{ fontSize: 16 }}>
            {strength.score || "—"}
          </AppText>
        </View>
        <Sparkline values={trend} width={300} height={80} emptyLabel="Log a few sessions to start the trend" />
        <AppText variant="caption">
          {trend.length > 1
            ? `${trend[trend.length - 1] - trend[0] >= 0 ? "+" : ""}${trend[trend.length - 1] - trend[0]} points across ${trend.length} snapshots.`
            : "The rating snapshots whenever you finish a session."}
        </AppText>
      </Card>

      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
          <AppText variant="label">Bodyweight</AppText>
          <AppText variant="metricSmall" style={{ fontSize: 16 }} color={weightDelta <= 0 ? palette.mint : palette.amber}>
            {profile ? formatWeight(profile.weightKg, units) : "—"}
          </AppText>
        </View>
        <Sparkline
          values={weights.map((entry) => entry.kg)}
          width={300}
          height={64}
          color={palette.mint}
          fill="rgba(111,227,193,0.16)"
          emptyLabel="Log bodyweight to see the trend"
        />
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <AppText variant="caption">
            {weights.length > 1 ? `${weightDelta >= 0 ? "+" : ""}${weightDelta.toFixed(1)} kg across the range` : "No trend yet"}
          </AppText>
          <Button label="Log weight" variant="ghost" size="sm" onPress={() => setSheetOpen(true)} />
        </View>
      </Card>

      <SectionHeader title="Measurements" eyebrow="Waist, chest, arm, thigh" />
      <MeasurementsCard compact />

      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <AppText variant="label">Weekly volume</AppText>
          <AppText variant="caption">last 8 weeks</AppText>
        </View>
        <BarChart values={weekly.map((week) => week.total)} labels={weekly.map((week) => week.label)} height={92} highlightIndex={weekly.length - 1} />
      </Card>

      <SectionHeader title="Nutrition" eyebrow="7-day average" action="Log food" onAction={() => router.push("/(tabs)/nutrition")} />
      <Card style={{ gap: 10 }}>
        {adherence && targets ? (
          <>
            <AdherenceRow label="Calories" value={adherence.avgKcal} target={targets.kcal} unit="kcal" />
            <AdherenceRow label="Protein" value={adherence.avgProtein} target={targets.protein} unit="g" />
            <AppText variant="caption">
              Averaged over {adherence.days} logged {adherence.days === 1 ? "day" : "days"}. Unlogged days are excluded so a missed log does not read as a deficit.
            </AppText>
          </>
        ) : (
          <AppText variant="caption">Log meals for a week and adherence appears here against your {targets?.kcal ?? 0} kcal target.</AppText>
        )}
      </Card>

      <SectionHeader title="Best lifts" eyebrow="Current e1RM" action="Rank" onAction={() => router.push("/(tabs)/rank")} />
      <Card padded={false}>
        {strength.lifts.slice(0, 5).map((lift, index) => (
          <View key={lift.lift}>
            {index > 0 ? <Divider /> : null}
            <View style={styles.row}>
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
                  {lift.exerciseName}
                </AppText>
                <AppText variant="caption">
                  {lift.bestWeight} kg × {lift.bestReps} · {lift.ratio.toFixed(2)}× BW
                </AppText>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <AppText variant="metricSmall" style={{ fontSize: 14 }}>
                  {formatWeight(lift.bestE1rm, units)}
                </AppText>
                <AppText variant="caption" style={{ fontSize: 9.5 }}>
                  {lift.tier}
                </AppText>
              </View>
            </View>
          </View>
        ))}
        {strength.lifts.length === 0 ? (
          <View style={{ padding: 14 }}>
            <AppText variant="caption">No rankable sets yet. Log a squat, bench, deadlift or press to fill this table.</AppText>
          </View>
        ) : null}
      </Card>

      <SectionHeader title="Recent sessions" eyebrow={`${sessions.length} total`} action="View all" onAction={() => router.push("/history")} />
      <Card padded={false}>
        {[...sessions]
          .sort((a, b) => (b.finishedAt ?? b.startedAt) - (a.finishedAt ?? a.startedAt))
          .slice(0, 5)
          .map((session, index) => (
            <View key={session.id}>
              {index > 0 ? <Divider /> : null}
              <Pressable
                onPress={() => router.push(`/history/${session.id}`)}
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
              >
                <View style={{ flex: 1, gap: 1 }}>
                  <AppText variant="bodyStrong" style={{ fontSize: 12.5 }} numberOfLines={1}>
                    {session.title}
                  </AppText>
                  <AppText variant="caption" style={{ fontSize: 10 }}>
                    {formatShortDate(new Date(session.finishedAt ?? session.startedAt))} · {sessionSets(session)} sets · {(sessionVolume(session) / 1000).toFixed(1)}t
                  </AppText>
                </View>
                <AppText variant="label" color={palette.textMuted}>
                  {session.rehab ? "REHAB" : "LIFT"}
                </AppText>
                <MaterialCommunityIcons name="chevron-right" size={16} color={palette.textMuted} />
              </Pressable>
            </View>
          ))}
        {sessions.length === 0 ? (
          <View style={{ padding: 14 }}>
            <AppText variant="caption">Nothing logged yet.</AppText>
          </View>
        ) : null}
      </Card>

      <Sheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Log bodyweight"
        subtitle="One entry per day. The rating recalculates against the new bodyweight."
        footer={
          <Button
            label="Save"
            disabled={!weightInput || Number.isNaN(Number(weightInput))}
            onPress={() => {
              logWeight(Number(weightInput));
              setWeightInput("");
              setSheetOpen(false);
            }}
          />
        }
      >
        <Field
          label={`Bodyweight (${units === "metric" ? "kg" : "lb"})`}
          value={weightInput}
          onChangeText={setWeightInput}
          keyboardType="decimal-pad"
          placeholder={profile ? `${profile.weightKg}` : "75"}
        />
      </Sheet>
    </Screen>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <Card style={{ flex: 1, gap: 2, paddingVertical: 12 }}>
      <AppText variant="label" style={{ fontSize: 8.5 }}>
        {label}
      </AppText>
      <AppText variant="metricSmall" style={{ fontSize: 20 }}>
        {value}
      </AppText>
      <AppText variant="caption" style={{ fontSize: 9.5 }}>
        {hint}
      </AppText>
    </Card>
  );
}

function AdherenceRow({ label, value, target, unit }: { label: string; value: number; target: number; unit: string }) {
  const ratio = target > 0 ? Math.min(1.2, value / target) : 0;
  const over = value > target * 1.05;
  return (
    <View style={{ gap: 5 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <AppText variant="caption">{label}</AppText>
        <AppText variant="caption" color={over ? palette.amber : palette.text}>
          {Math.round(value)} / {Math.round(target)} {unit}
        </AppText>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.min(100, ratio * 100)}%`, backgroundColor: over ? palette.amber : palette.ember }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 11 },
  track: { height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.07)", overflow: "hidden" },
  fill: { height: "100%", borderRadius: 3 },
});
