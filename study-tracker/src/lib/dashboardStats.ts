import {
  format,
  parseISO,
  differenceInCalendarDays,
  subDays,
  isWithinInterval,
  startOfDay,
} from "date-fns";
import type { Task } from "@/types";
import {
  isTaskBacklog,
  isTaskToday,
  isTaskUpcoming,
  todayIso,
} from "@/lib/backlog";

export interface OverallProgress {
  completed: number;
  total: number;
  percent: number; // 0-100, rounded
}

export function getOverallProgress(tasks: Task[]): OverallProgress {
  const completed = tasks.filter((t) => t.status === "completed").length;
  const total = tasks.length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  return {
    completed,
    total,
    percent,
  };
}

export function getRemainingCount(tasks: Task[]): number {
  return tasks.filter((t) => t.status !== "completed").length;
}

export function getBacklogCount(tasks: Task[]): number {
  return tasks.filter((task) => isTaskBacklog(task)).length;
}

// Current streak: consecutive calendar days (ending today or yesterday)
// that have at least one completed task.
export function getCurrentStreak(tasks: Task[]): number {
  const completedDays = new Set(
    tasks
      .filter((t) => t.completedAt)
      .map((t) => format(parseISO(t.completedAt as string), "yyyy-MM-dd"))
  );

  if (completedDays.size === 0) return 0;

  const today = startOfDay(new Date());

  const startsToday = completedDays.has(format(today, "yyyy-MM-dd"));
  const startsYesterday = completedDays.has(
    format(subDays(today, 1), "yyyy-MM-dd")
  );

  if (!startsToday && !startsYesterday) return 0;

  let streak = 0;
  let cursor = startsToday ? today : subDays(today, 1);

  while (completedDays.has(format(cursor, "yyyy-MM-dd"))) {
    streak++;
    cursor = subDays(cursor, 1);
  }

  return streak;
}

export interface WeeklyTrend {
  thisWeek: number;
  lastWeek: number;
  deltaPercent: number | null;
}

export function getWeeklyTrend(tasks: Task[]): WeeklyTrend {
  const now = new Date();

  const thisWeekStart = subDays(now, 6);
  const lastWeekStart = subDays(now, 13);
  const lastWeekEnd = subDays(now, 7);

  let thisWeek = 0;
  let lastWeek = 0;

  for (const task of tasks) {
    if (!task.completedAt) continue;

    const completedDate = parseISO(task.completedAt);

    if (
      isWithinInterval(completedDate, {
        start: startOfDay(thisWeekStart),
        end: now,
      })
    ) {
      thisWeek++;
    } else if (
      isWithinInterval(completedDate, {
        start: startOfDay(lastWeekStart),
        end: lastWeekEnd,
      })
    ) {
      lastWeek++;
    }
  }

  const deltaPercent =
    lastWeek === 0
      ? null
      : Math.round(((thisWeek - lastWeek) / lastWeek) * 100);

  return {
    thisWeek,
    lastWeek,
    deltaPercent,
  };
}

export function getTodayTasks(tasks: Task[]): Task[] {
  return tasks.filter(
    (t) => t.status !== "completed" && isTaskToday(t)
  );
}

export function getUpcomingTasks(tasks: Task[], limit = 5): Task[] {
  return tasks
    .filter((t) => t.status !== "completed" && isTaskUpcoming(t))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, limit);
}

// Estimated days until the last scheduled task.
export function daysUntilLastTask(tasks: Task[]): number | null {
  const pending = tasks.filter((t) => t.status !== "completed");

  if (pending.length === 0) return null;

  const latest = pending.reduce(
    (max, task) => (task.date > max ? task.date : max),
    pending[0].date
  );

  return differenceInCalendarDays(
    parseISO(latest),
    parseISO(todayIso())
  );
}
