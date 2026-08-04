import { format, parseISO, addDays } from "date-fns";
import type { Task } from "@/types";

// Backlog is a *derived* state, not something the user sets directly.
//
// Rule: a task scheduled for date D stays a "Today's Task" until
// 6:00 AM local time on D+1 — not midnight. Only after that 6 AM
// cutoff does it flip to "Backlog" (if still not completed).
// Example: a task dated Aug 1 is still "Today's Task" at Aug 2, 5:59 AM,
// and becomes "Backlog" at Aug 2, 6:00 AM onward.
//
// All classification funnels through `getEffectiveTodayDate()` below,
// so the 6 AM rule only has to be implemented once.

export type EffectiveStatus = "completed" | "backlog" | "today" | "upcoming" | "pending";

const BACKLOG_CUTOFF_HOUR = 6;

/**
 * The "effective today" date string (yyyy-MM-dd), accounting for the
 * 6 AM grace period. Before 6 AM local time, effective-today is still
 * *yesterday's* calendar date; from 6 AM onward it's the real today.
 */
export function getEffectiveTodayDate(now: Date = new Date()): string {
  const effective = now.getHours() < BACKLOG_CUTOFF_HOUR ? addDays(now, -1) : now;
  return format(effective, "yyyy-MM-dd");
}

export function todayIso(): string {
  return getEffectiveTodayDate();
}

export function isTaskBacklog(task: Task, now: Date = new Date()): boolean {
  if (task.status === "completed") return false;
  return task.date < getEffectiveTodayDate(now);
}

export function isTaskToday(task: Task, now: Date = new Date()): boolean {
  return task.date === getEffectiveTodayDate(now);
}

export function isTaskUpcoming(task: Task, now: Date = new Date()): boolean {
  return task.date > getEffectiveTodayDate(now);
}

export function getEffectiveStatus(task: Task, now: Date = new Date()): EffectiveStatus {
  if (task.status === "completed") return "completed";
  if (isTaskBacklog(task, now)) return "backlog";
  if (isTaskToday(task, now)) return "today";
  if (isTaskUpcoming(task, now)) return "upcoming";
  return "pending";
}

export function formatDisplayDate(iso: string): string {
  try {
    return format(parseISO(iso), "MMM d, yyyy");
  } catch {
    return iso;
  }
}
