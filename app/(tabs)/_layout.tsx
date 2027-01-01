import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";
import { Platform, StyleSheet } from "react-native";

import { useAppStore } from "@/lib/store/useAppStore";
import { palette, fonts } from "@/lib/design/tokens";

const TABS = [
  { name: "index", title: "Today", icon: "flash-outline", active: "flash" },
  { name: "train", title: "Train", icon: "dumbbell", active: "dumbbell" },
  { name: "nutrition", title: "Fuel", icon: "food-apple-outline", active: "food-apple" },
  { name: "body", title: "Body", icon: "human", active: "human" },
  { name: "rank", title: "Rank", icon: "trophy-outline", active: "trophy" },
] as const;

export default function TabLayout() {
  const profile = useAppStore((state) => state.profile);

  if (!profile) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.ember,
        tabBarInactiveTintColor: palette.textMuted,
        tabBarStyle: styles.bar,
        tabBarItemStyle: styles.item,
        tabBarLabelStyle: styles.label,
        sceneStyle: { backgroundColor: palette.bg },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, focused }) => (
              <MaterialCommunityIcons
                name={(focused ? tab.active : tab.icon) as never}
                size={22}
                color={color as string}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: Platform.OS === "web" ? 14 : 16,
    // React Navigation renders both icon states in normal flow on web; give the
    // label enough room there. Android uses the native tab bar layout.
    height: Platform.OS === "web" ? 90 : 66,
    paddingTop: 8,
    paddingBottom: 8,
    borderRadius: 22,
    backgroundColor: "rgba(20,20,23,0.96)",
    borderTopWidth: 0,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    elevation: 0,
    shadowColor: "#000",
    shadowOpacity: 0.5,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
  },
  item: { paddingVertical: 2 },
  label: {
    fontFamily: fonts.mono,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
});
