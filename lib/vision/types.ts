import type { VisionLabel } from "@/lib/vision/food-labels";

export type { VisionLabel };

export interface LabelResult {
  available: boolean;
  labels: VisionLabel[];
  reason?: string;
}
