import type { Plan, PlanDay, SessionLog } from "@shared/domain";

import { todayKey } from "./nutrition";

export const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

const JS_WEEKDAY = [1, 2, 3, 4, 5, 6, 0] as const;

export const parseDateKey = (key: string): Date => {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1, 12, 0, 0, 0);
};

export const startOfWeek = (date: Date): Date => {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
  const offset = (copy.getDay() + 6) % 7;
  copy.setDate(copy.getDate() - offset);
  return copy;
};

export const weekDates = (anchor: Date = new Date()): Date[] => {
  const start = startOfWeek(anchor);
  return Array.from({ length: 7 }).map((_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
};

export const trainingWeekdays = (daysPerWeek: number): number[] => {
  if (daysPerWeek <= 2) return [1, 4];
  if (daysPerWeek === 3) return [1, 3, 5];
  if (daysPerWeek === 4) return [1, 2, 4, 5];
  if (daysPerWeek === 5) return [1, 2, 3, 4, 5];
  return [1, 2, 3, 4, 5, 6];
};

/** Maps a date to the plan day scheduled that weekday. */
export const planDayForDate = (plan: Plan | null, date: Date): PlanDay | null => {
  if (!plan || plan.days.length === 0) return null;
  const weekdays = trainingWeekdays(plan.daysPerWeek || plan.days.length);
  const jsDay = date.getDay();
  const index = weekdays.indexOf(jsDay);
  if (index < 0) return null;
  return plan.days[index % plan.days.length] ?? null;
};

export type ScheduleStatus = "done" | "missed" | "today" | "upcoming" | "rest";

export interface ScheduleItem {
  date: Date;
  dateKey: string;
  weekday: string;
  day: PlanDay | null;
  session: SessionLog | null;
  status: ScheduleStatus;
}

const finishedKey = (session: SessionLog): string =>
  todayKey(new Date(session.finishedAt ?? session.startedAt));

export const weekSchedule = (
  plan: Plan | null,
  sessions: SessionLog[],
  anchor: Date = new Date(),
): ScheduleItem[] => {
  const today = todayKey();
  return weekDates(anchor).map((date, index) => {
    const key = todayKey(date);
    const day = planDayForDate(plan, date);
    const session =
      (day
        ? sessions.find(
            (item) =>
              item.planId === plan?.id &&
              item.dayId === day.id &&
              finishedKey(item) === key,
          )
        : null) ?? null;
    let status: ScheduleStatus = "rest";
    if (day) {
      if (session) status = "done";
      else if (key < today) status = "missed";
      else if (key === today) status = "today";
      else status = "upcoming";
    }
    return {
      date,
      dateKey: key,
      weekday: WEEKDAY_LABELS[index],
      day,
      session,
      status,
    };
  });
};
