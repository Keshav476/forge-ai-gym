import type { LabelResult } from "@/lib/vision/types";

/** ML Kit is Android-only; the web preview shows the manual estimate instead. */
export async function labelFoodImage(_uri: string): Promise<LabelResult> {
  return {
    available: false,
    labels: [],
    reason: "The on-device scanner runs in the Android app. Use the manual estimate here.",
  };
}
