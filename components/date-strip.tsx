import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/text";
import { palette, radius } from "@/lib/design/tokens";
import { todayKey } from "@/lib/domain/nutrition";
import { parseDateKey, startOfWeek, weekDates } from "@/lib/domain/schedule";

export function DateStrip({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (key: string) => void;
}) {
  const [anchor, setAnchor] = useState(() => startOfWeek(parseDateKey(selected)));
  const today = todayKey();

  useEffect(() => {
    const selectedDate = parseDateKey(selected);
    const start = startOfWeek(selectedDate);
    if (start.getTime() !== anchor.getTime()) setAnchor(start);
  }, [selected, anchor]);

  const days = useMemo(() => weekDates(anchor), [anchor]);
  const monthLabel = parseDateKey(selected).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  const shift = (direction: number) => {
    const next = new Date(anchor);
    next.setDate(next.getDate() + direction * 7);
    setAnchor(startOfWeek(next));
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <AppText variant="label" color={palette.textDim}>
          {monthLabel}
        </AppText>
        <View style={styles.headerActions}>
          {selected !== today ? (
            <Pressable onPress={() => onSelect(today)} style={styles.todayBtn}>
              <AppText variant="label" color={palette.ember} style={{ fontSize: 8.5 }}>
                Today
              </AppText>
            </Pressable>
          ) : null}
          <Pressable onPress={() => shift(-1)} hitSlop={8} style={styles.nav}>
            <MaterialCommunityIcons name="chevron-left" size={18} color={palette.textDim} />
          </Pressable>
          <Pressable onPress={() => shift(1)} hitSlop={8} style={styles.nav}>
            <MaterialCommunityIcons name="chevron-right" size={18} color={palette.textDim} />
          </Pressable>
        </View>
      </View>
      <View style={styles.days}>
        {days.map((date) => {
          const key = todayKey(date);
          const active = key === selected;
          const isToday = key === today;
          return (
            <Pressable
              key={key}
              onPress={() => onSelect(key)}
              style={({ pressed }) => [
                styles.day,
                active && styles.dayActive,
                isToday && !active && styles.dayToday,
                pressed && { opacity: 0.72 },
              ]}
            >
              <AppText
                variant="label"
                color={active ? palette.black : isToday ? palette.ember : palette.textMuted}
                style={styles.weekday}
              >
                {date.toLocaleDateString("en-GB", { weekday: "short" }).slice(0, 2)}
              </AppText>
              <AppText
                variant="metricSmall"
                color={active ? palette.black : palette.text}
                style={styles.dayNumber}
              >
                {date.getDate()}
              </AppText>
              {isToday ? <View style={[styles.dot, active && { backgroundColor: palette.black }]} /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 4 },
  todayBtn: {
    borderWidth: 1,
    borderColor: "rgba(255,90,31,0.35)",
    backgroundColor: "rgba(255,90,31,0.08)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    marginRight: 2,
  },
  nav: {
    width: 28,
    height: 28,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: palette.hairline,
  },
  days: { flexDirection: "row", gap: 4 },
  day: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "transparent",
  },
  dayActive: { backgroundColor: palette.ember, borderColor: palette.ember },
  dayToday: { borderColor: "rgba(255,90,31,0.35)", backgroundColor: "rgba(255,90,31,0.06)" },
  weekday: { fontSize: 8, letterSpacing: 0.7 },
  dayNumber: { fontSize: 17, lineHeight: 20 },
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: palette.ember },
});
