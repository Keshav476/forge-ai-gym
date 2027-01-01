import type { VisionLabel } from "@/lib/vision/food-labels";
import type { LabelResult } from "@/lib/vision/types";

interface NativeLabeler {
  label: (uri: string) => Promise<VisionLabel[]>;
}

/**
 * Runs Google ML Kit image labeling on the phone. The model is bundled with the Android build,
 * so the scan works offline and never sends the photo anywhere.
 */
export async function labelFoodImage(uri: string): Promise<LabelResult> {
  try {
    // The package throws a linking error when it is opened in Expo Go, so it is required lazily.
    const module = require("@react-native-ml-kit/image-labeling") as
      | { default?: NativeLabeler }
      | NativeLabeler;
    const labeler = (module as { default?: NativeLabeler }).default ?? (module as NativeLabeler);
    if (!labeler || typeof labeler.label !== "function") {
      return {
        available: false,
        labels: [],
        reason: "The on-device scanner is not linked in this build.",
      };
    }

    const raw = await labeler.label(uri);
    const labels = (Array.isArray(raw) ? raw : [])
      .filter((label) => typeof label?.text === "string" && label.text.length > 0)
      .map((label) => ({
        text: label.text,
        confidence: Number.isFinite(label.confidence) ? label.confidence : 0,
        index: label.index,
      }))
      .filter((label) => label.confidence >= 0.5)
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 12);

    return { available: true, labels };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return {
      available: false,
      labels: [],
      reason: /linked|native module|Expo Go/i.test(message)
        ? "The on-device scanner needs the installed Android build, not Expo Go."
        : "The on-device scanner could not read this image. Try another photo.",
    };
  }
}
