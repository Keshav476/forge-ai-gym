import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import type { SessionLog } from "@shared/domain";

import { BackHeader } from "@/components/app-header";
import { AppText } from "@/components/ui/text";
import { Card, Chip, Divider, EmptyState } from "@/components/ui/primitives";
import { Screen, SectionHeader } from "@/components/ui/screen";
import { palette, radius } from "@/lib/design/tokens";
import { useAppStore } from "@/lib/store/useAppStore";
import { formatRelative, formatShortDate, sessionSets, sessionVolume } from "@/lib/utils/format";

type Filter = "all" | "plan" | "freestyle" | "rehab";

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: "all", label: "All" },
  { value: "plan", label: "Plan" },
  { value: "freestyle", label: "Freestyle" },
  { value: "rehab", label: "Rehab" },
];

const monthKey = (session: SessionLog) => {
  const date = new Date(session.finishedAt ?? session.startedAt);
  return date.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
};

export default function HistoryScreen() {
  const router = useRouter();
  const sessions = useAppStore((state) => state.sessions);
  const [filter, setFilter] = useState<Filter>("all");

  const sorted = useMemo(
    () => [...sessions].sort((a, b) => (b.finishedAt ?? b.startedAt) - (a.finishedAt ?? a.startedAt)),
    [sessions],
  );

  const filtered = sorted.filter((session) => {
    if (filter === "all") return true;
    if (filter === "rehab") return session.rehab;
    if (filter === "plan") return !session.rehab && Boolean(session.planId);
    return !session.rehab && !session.planId;
  });

  const groups = useMemo(() => {
    const map = new Map<string, SessionLog[]>();
    for (const session of filtered) {
      const key = monthKey(session);
      map.set(key, [...(map.get(key) ?? []), session]);
    }
    return [...map.entries()];
  }, [filtered]);

  return (
    <Screen glow>
      <BackHeader title="History" />

      <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
        {FILTERS.map((item) => (
          <Chip key={item.value} label={item.label} active={filter === item.value} onPress={() => setFilter(item.value)} />
        ))}
      </View>

      <View style={{ flexDirection: "row", gap: 8 }}>
        <Metric label="Sessions" value={`${filtered.length}`} />
        <Metric
          label="Volume"
          value={`${(filtered.reduce((sum, session) => sum + sessionVolume(session), 0) / 1000).toFixed(1)}t`}
        />
        <Metric label="Sets" value={`${filtered.reduce((sum, session) => sum + sessionSets(session), 0)}`} />
      </View>

      {groups.length === 0 ? (
        <EmptyState
          title="No sessions here yet"
          body="Finish a workout and it will land in this log, ready to repeat or inspect set by set."
          icon={<MaterialCommunityIcons name="history" size={28} color={palette.textMuted} />}
        />
      ) : (
        groups.map(([month, items]) => (
          <View key={month} style={{ gap: 8 }}>
            <SectionHeader title={month} eyebrow={`${items.length} ${items.length === 1 ? "session" : "sessions"}`} />
            <Card padded={false}>
              {items.map((session, index) => (
                <View key={session.id}>
                  {index > 0 ? <Divider /> : null}
                  <Pressable
                    onPress={() => router.push(`/history/${session.id}`)}
                    style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
                  >
                    <View style={styles.dateBox}>
                      <AppText variant="label" style={{ fontSize: 7.5 }}>
                        {new Date(session.finishedAt ?? session.startedAt)
                          .toLocaleDateString("en-GB", { weekday: "short" })
                          .toUpperCase()}
                      </AppText>
                      <AppText variant="metricSmall" style={{ fontSize: 17 }}>
                        {new Date(session.finishedAt ?? session.startedAt).getDate()}
                      </AppText>
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <AppText variant="bodyStrong" style={{ fontSize: 13.5 }} numberOfLines={1}>
                        {session.title}
                      </AppText>
                      <AppText variant="caption" numberOfLines={1}>
                        {session.focus} · {sessionSets(session)} sets · {Math.round(sessionVolume(session)).toLocaleString()} kg
                      </AppText>
                      <AppText variant="caption" color={palette.textMuted} style={{ fontSize: 9 }}>
                        {formatRelative(session.finishedAt)} · {session.entries.length} movements
                      </AppText>
                    </View>
                    {session.rehab ? (
                      <View style={styles.tag}>
                        <AppText variant="label" color={palette.mint} style={{ fontSize: 7 }}>
                          REHAB
                        </AppText>
                      </View>
                    ) : null}
                    <MaterialCommunityIcons name="chevron-right" size={17} color={palette.textMuted} />
                  </Pressable>
                </View>
              ))}
            </Card>
          </View>
        ))
      )}

      <AppText variant="caption" style={{ fontSize: 10 }}>
        Sessions are stored on this device. Export a JSON backup from Profile before changing phones.
      </AppText>
    </Screen>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <Card style={{ flex: 1, gap: 2, paddingVertical: 11 }}>
      <AppText variant="label" style={{ fontSize: 8 }}>
        {label}
      </AppText>
      <AppText variant="metricSmall" style={{ fontSize: 18 }}>
        {value}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 10 },
  dateBox: {
    width: 42,
    height: 44,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: palette.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  tag: {
    borderWidth: 1,
    borderColor: "rgba(111,227,193,0.35)",
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
});
