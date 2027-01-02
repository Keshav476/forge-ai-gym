import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

let configured = false;
let activeId: string | null = null;

const configure = async (): Promise<boolean> => {
  if (Platform.OS === "web") return false;
  if (!configured) {
    configured = true;
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("rest-timer", {
        name: "Rest timer",
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 180, 250],
        lightColor: "#FF5A1F",
        sound: "default",
      });
    }
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
};

/**
 * Schedules a local notification for the end of a rest period. This is best-effort: a denied
 * permission or a web build should never block set logging.
 */
export const scheduleRestNotification = async (seconds: number): Promise<string | null> => {
  try {
    if (!(await configure())) return null;
    await cancelRestNotification();
    activeId = await Notifications.scheduleNotificationAsync({
      content: {
        title: "Rest complete",
        body: "Time for the next set. Open Forge to log it.",
        sound: "default",
        data: { kind: "rest-timer" },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(1, Math.round(seconds)),
        repeats: false,
      },
    });
    return activeId;
  } catch {
    return null;
  }
};

export const cancelRestNotification = async (): Promise<void> => {
  if (!activeId) return;
  const id = activeId;
  activeId = null;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // The notification may already have fired.
  }
};
