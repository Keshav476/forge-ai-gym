import type { SessionLog, UnitSystem } from "@shared/domain";

export const toDisplayWeight = (kg: number, units: UnitSystem): number =>
  units === "imperial" ? kg * 2.2046 : kg;

export const fromDisplayWeight = (value: number, units: UnitSystem): number =>
  units === "imperial" ? value / 2.2046 : value;

export const formatWeight = (kg: number, units: UnitSystem = "metric", digits = 1): string => {
  const value = toDisplayWeight(kg, units);
  const rounded = Math.abs(value % 1) < 0.05 ? Math.round(value) : Number(value.toFixed(digits));
  return `${rounded} ${units === "imperial" ? "lb" : "kg"}`;
};

export const formatHeight = (cm: number, units: UnitSystem = "metric"): string => {
  if (units === "imperial") {
    const totalInches = Math.round(cm / 2.54);
    const feet = Math.floor(totalInches / 12);
    return `${feet}'${totalInches % 12}"`;
  }
  return `${Math.round(cm)} cm`;
};

export const formatRelative = (timestamp: number | null | undefined): string => {
  if (!timestamp) return "never";
  const diff = Date.now() - timestamp;
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.round(days / 7);
  return `${weeks}w ago`;
};

export const formatHours = (hours: number): string => {
  if (hours <= 0) return "Ready";
  if (hours < 24) return `${Math.round(hours)}h`;
  const days = Math.floor(hours / 24);
  const rest = Math.round(hours % 24);
  return rest > 0 ? `${days}d ${rest}h` : `${days}d`;
};

export const formatShortDate = (date: Date = new Date()): string =>
  date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

export const sessionVolume = (session: SessionLog): number =>
  session.entries.reduce(
    (total, entry) =>
      total +
      entry.sets.reduce(
        (sum, set) => sum + (set.type === "warmup" || set.bodyweight ? 0 : set.weightKg) * set.reps,
        0,
      ),
    0,
  );

export const sessionSets = (session: SessionLog): number =>
  session.entries.reduce(
    (total, entry) => total + entry.sets.filter((set) => set.type !== "warmup").length,
    0,
  );

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const pct = (value: number, target: number): number =>
  target <= 0 ? 0 : Math.min(1.25, value / target);

export const weekdayShort = (date: Date): string => date.toLocaleDateString("en-GB", { weekday: "short" });

export const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "A";
