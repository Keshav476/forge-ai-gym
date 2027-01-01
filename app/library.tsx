import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { Exercise } from "@shared/domain";

import { BackHeader } from "@/components/app-header";
import { AppText } from "@/components/ui/text";
import { Card, Chip } from "@/components/ui/primitives";
import { Field } from "@/components/ui/form";
import { palette } from "@/lib/design/tokens";
import { EXERCISES, searchExercises } from "@/lib/data/exercises";
import { MUSCLE_LIST } from "@/lib/domain/muscles";
import { useAppStore } from "@/lib/store/useAppStore";

const EQUIPMENT = ["barbell", "dumbbell", "machine", "cable", "bodyweight", "kettlebell", "bands"];
const LEVELS = ["beginner", "intermediate", "advanced"];

export default function LibraryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ q?: string; add?: string; rankable?: string }>();
  const [query, setQuery] = useState(params.q ?? "");
  const [muscle, setMuscle] = useState<string | null>(null);
  const [equipment, setEquipment] = useState<string | null>(null);
  const [level, setLevel] = useState<string | null>(null);
  const [rankableOnly, setRankableOnly] = useState(params.rankable === "1");
  const activeSession = useAppStore((state) => state.activeSession);
  const addExercise = useAppStore((state) => state.addExercise);

  const results = useMemo(() => {
    const base = searchExercises({
      query,
      muscles: muscle ? [muscle] : undefined,
      equipment: equipment ? [equipment] : undefined,
      levels: level ? [level] : undefined,
    });
    return rankableOnly ? base.filter((exercise) => exercise.rankLift) : base;
  }, [query, muscle, equipment, level, rankableOnly]);

  const onAdd = (exercise: Exercise) => {
    if (activeSession) {
      addExercise(exercise.id);
      router.back();
    } else {
      router.push(`/exercise/${exercise.id}`);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={["top", "left", "right"]}>
      <View style={{ paddingHorizontal: 20 }}>
        <BackHeader title="Library" right={<AppText variant="label">{results.length} / {EXERCISES.length}</AppText>} />
        <Field label="Search" value={query} onChangeText={setQuery} placeholder="Exercise, muscle or pattern" />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filterRow}>
        <Chip label="All muscles" active={!muscle} onPress={() => setMuscle(null)} />
        {MUSCLE_LIST.map((item) => (
          <Chip
            key={item.key}
            label={item.label}
            active={muscle === item.key}
            onPress={() => setMuscle(muscle === item.key ? null : item.key)}
          />
        ))}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filterRow}>
        <Chip label="Any kit" active={!equipment} onPress={() => setEquipment(null)} />
        {EQUIPMENT.map((item) => (
          <Chip key={item} label={item} active={equipment === item} onPress={() => setEquipment(equipment === item ? null : item)} />
        ))}
        <Chip label="Rankable" active={rankableOnly} onPress={() => setRankableOnly((value) => !value)} />
        {LEVELS.map((item) => (
          <Chip key={item} label={item} active={level === item} onPress={() => setLevel(level === item ? null : item)} />
        ))}
      </ScrollView>

      <FlatList
        data={results}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, gap: 8 }}
        showsVerticalScrollIndicator={false}
        initialNumToRender={12}
        windowSize={8}
        ListEmptyComponent={
          <Card style={{ alignItems: "center", gap: 8, paddingVertical: 30 }}>
            <MaterialCommunityIcons name="magnify-close" size={26} color={palette.textMuted} />
            <AppText variant="bodyStrong">No movements match</AppText>
            <AppText variant="caption" align="center">
              Clear a filter or search a muscle group like "chest" or "hamstrings".
            </AppText>
          </Card>
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/exercise/${item.id}`)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
            {item.image ? (
              <Image source={{ uri: item.image }} style={styles.thumb} contentFit="cover" transition={160} />
            ) : (
              <View style={[styles.thumb, styles.thumbFallback]}>
                <MaterialCommunityIcons name="dumbbell" size={18} color={palette.textMuted} />
              </View>
            )}
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="bodyStrong" numberOfLines={1} style={{ fontSize: 13.5 }}>
                {item.name}
              </AppText>
              <AppText variant="caption" numberOfLines={1}>
                {item.primary.join(" · ")} · {item.equipment} · {item.level}
              </AppText>
            </View>
            {item.rankLift ? (
              <View style={styles.rankTag}>
                <AppText variant="label" color={palette.ember} style={{ fontSize: 7.5 }}>
                  RANK
                </AppText>
              </View>
            ) : null}
            {activeSession ? (
              <Pressable onPress={() => onAdd(item)} hitSlop={8} style={styles.addBtn}>
                <MaterialCommunityIcons name="plus" size={16} color={palette.ember} />
              </Pressable>
            ) : (
              <MaterialCommunityIcons name="chevron-right" size={18} color={palette.textMuted} />
            )}
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bg },
  filterRow: { gap: 8, paddingHorizontal: 20, paddingVertical: 8, alignItems: "center" },
  filterScroll: { flexGrow: 0, maxHeight: 50 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.hairline,
    borderRadius: 12,
    padding: 10,
  },
  thumb: { width: 52, height: 52, borderRadius: 8, backgroundColor: palette.elevated },
  thumbFallback: { alignItems: "center", justifyContent: "center" },
  rankTag: { borderWidth: 1, borderColor: "rgba(255,90,31,0.4)", borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2 },
  addBtn: {
    width: 30,
    height: 30,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,90,31,0.4)",
    backgroundColor: "rgba(255,90,31,0.08)",
  },
});
