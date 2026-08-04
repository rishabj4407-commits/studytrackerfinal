import { format, parseISO, subDays, startOfWeek, subWeeks, startOfMonth, subMonths, isWithinInterval } from "date-fns";
import type { Task, Subject } from "@/types";

export interface SubjectProgressRow {
  subject: string;
  completed: number;
  remaining: number;
  total: number;
  percent: number;
  color: string;
}

export function getSubjectProgress(tasks: Task[], subjects: Subject[]): SubjectProgressRow[] {
  const colorFor = (name: string) => subjects.find((s) => s.name === name)?.color ?? "#6366F1";
  const bySubject = new Map<string, Task[]>();
  for (const t of tasks) {
    if (!bySubject.has(t.subject)) bySubject.set(t.subject, []);
    bySubject.get(t.subject)!.push(t);
  }
  return Array.from(bySubject.entries())
    .map(([subject, list]) => {
      const completed = list.filter((t) => t.status === "completed").length;
      const total = list.length;
      return {
        subject,
        completed,
        remaining: total - completed,
        total,
        percent: total === 0 ? 0 : Math.round((completed / total) * 100),
        color: colorFor(subject),
      };
    })
    .sort((a, b) => b.total - a.total);
}

export interface SubjectDistributionRow {
  subject: string;
  minutes: number;
  percent: number;
  color: string;
}

// Distribution of *actual time invested* (completed tasks only) across
// subjects — answers "where has my study time gone so far?"
export function getSubjectDistribution(tasks: Task[], subjects: Subject[]): SubjectDistributionRow[] {
  const colorFor = (name: string) => subjects.find((s) => s.name === name)?.color ?? "#6366F1";
  const completed = tasks.filter((t) => t.status === "completed");
  const totalMinutes = completed.reduce((sum, t) => sum + t.durationMinutes, 0);
  const bySubject = new Map<string, number>();
  for (const t of completed) {
    bySubject.set(t.subject, (bySubject.get(t.subject) ?? 0) + t.durationMinutes);
  }
  return Array.from(bySubject.entries())
    .map(([subject, minutes]) => ({
      subject,
      minutes,
      percent: totalMinutes === 0 ? 0 : Math.round((minutes / totalMinutes) * 100),
      color: colorFor(subject),
    }))
    .sort((a, b) => b.minutes - a.minutes);
}

export interface DailyPoint {
  label: string;
  date: string;
  completed: number;
}

export function getDailyProductivity(tasks: Task[], days = 14): DailyPoint[] {
  const completedByDay = new Map<string, number>();
  for (const t of tasks) {
    if (!t.completedAt) continue;
    const day = format(parseISO(t.completedAt), "yyyy-MM-dd");
    completedByDay.set(day, (completedByDay.get(day) ?? 0) + 1);
  }
  const points: DailyPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = subDays(new Date(), i);
    const key = format(d, "yyyy-MM-dd");
    points.push({ label: format(d, "EEE d"), date: key, completed: completedByDay.get(key) ?? 0 });
  }
  return points;
}

export interface WeekPoint {
  label: string;
  completed: number;
}

export function getWeeklyProductivity(tasks: Task[], weeks = 8): WeekPoint[] {
  const points: WeekPoint[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = startOfWeek(subWeeks(new Date(), i), { weekStartsOn: 1 });
    const end = subDays(startOfWeek(subWeeks(new Date(), i - 1), { weekStartsOn: 1 }), 1);
    const count = tasks.filter(
      (t) => t.completedAt && isWithinInterval(parseISO(t.completedAt), { start, end })
    ).length;
    points.push({ label: format(start, "MMM d"), completed: count });
  }
  return points;
}

export interface MonthPoint {
  label: string;
  completed: number;
}

export function getMonthlyProductivity(tasks: Task[], months = 6): MonthPoint[] {
  const points: MonthPoint[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const start = startOfMonth(subMonths(new Date(), i));
    const end = subDays(startOfMonth(subMonths(new Date(), i - 1)), 1);
    const count = tasks.filter(
      (t) => t.completedAt && isWithinInterval(parseISO(t.completedAt), { start, end })
    ).length;
    points.push({ label: format(start, "MMM"), completed: count });
  }
  return points;
}

export interface HeatmapCell {
  date: string;
  minutes: number;
  level: 0 | 1 | 2 | 3 | 4; // intensity bucket for coloring
}

// Returns a flat list of the last `weeks * 7` days with study-minute
// totals, bucketed into 5 intensity levels for GitHub-style coloring.
export function getStudyHoursHeatmap(tasks: Task[], weeks = 12): HeatmapCell[] {
  const minutesByDay = new Map<string, number>();
  for (const t of tasks) {
    if (!t.completedAt) continue;
    const day = format(parseISO(t.completedAt), "yyyy-MM-dd");
    minutesByDay.set(day, (minutesByDay.get(day) ?? 0) + t.durationMinutes);
  }

  const totalDays = weeks * 7;
  const raw: { date: string; minutes: number }[] = [];
  for (let i = totalDays - 1; i >= 0; i--) {
    const d = subDays(new Date(), i);
    const key = format(d, "yyyy-MM-dd");
    raw.push({ date: key, minutes: minutesByDay.get(key) ?? 0 });
  }

  const max = Math.max(1, ...raw.map((r) => r.minutes));
  return raw.map((r) => {
    let level: HeatmapCell["level"] = 0;
    if (r.minutes > 0) {
      const ratio = r.minutes / max;
      level = ratio > 0.75 ? 4 : ratio > 0.5 ? 3 : ratio > 0.25 ? 2 : 1;
    }
    return { ...r, level };
  });
}

export interface CompletionEstimate {
  pace: number; // tasks/day, recent average
  remaining: number;
  etaDate: string | null; // null when there's not enough pace to estimate
  daysOut: number | null;
}

// Projects a finish date for currently-pending tasks based on the
// recent completion pace (last 14 days, or all-time if that's thin).
export function getCompletionEstimate(tasks: Task[]): CompletionEstimate {
  const remaining = tasks.filter((t) => t.status !== "completed").length;
  const recentWindow = 14;
  const recentCompletions = tasks.filter(
    (t) => t.completedAt && parseISO(t.completedAt) >= subDays(new Date(), recentWindow)
  ).length;

  let pace = recentCompletions / recentWindow;
  if (pace <= 0) {
    // fall back to all-time average if recent pace is flat
    const allCompleted = tasks.filter((t) => t.completedAt);
    if (allCompleted.length >= 2) {
      const earliest = allCompleted.reduce(
        (min, t) => (t.completedAt! < min ? t.completedAt! : min),
        allCompleted[0].completedAt!
      );
      const spanDays = Math.max(1, Math.round((Date.now() - parseISO(earliest).getTime()) / 86400000));
      pace = allCompleted.length / spanDays;
    }
  }

  if (pace <= 0 || remaining === 0) {
    return { pace: Math.round(pace * 10) / 10, remaining, etaDate: null, daysOut: null };
  }

  const daysOut = Math.ceil(remaining / pace);
  const eta = subDays(new Date(), -daysOut);
  return { pace: Math.round(pace * 10) / 10, remaining, etaDate: format(eta, "MMM d, yyyy"), daysOut };
}
