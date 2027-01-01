import type { LabelResult } from "@/lib/vision/types";

/**
 * Fallback used by Node/tests. Android resolves labeler.native.ts, web resolves labeler.web.ts.
 */
export async function labelFoodImage(_uri: string): Promise<LabelResult> {
  return {
    available: false,
    labels: [],
    reason: "On-device image labeling is not available in this build.",
  };
}
