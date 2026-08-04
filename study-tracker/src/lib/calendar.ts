import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isToday as dfIsToday,
} from "date-fns";
import type { Task, TestRecord } from "@/types";

export interface CalendarDay {
  date: string; // yyyy-MM-dd
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

export function getMonthGrid(year: number, month: number): CalendarDay[] {
  const monthStart = startOfMonth(new Date(year, month, 1));
  const monthEnd = endOfMonth(monthStart);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  return eachDayOfInterval({ start: gridStart, end: gridEnd }).map((d) => ({
    date: format(d, "yyyy-MM-dd"),
    dayNumber: d.getDate(),
    isCurrentMonth: isSameMonth(d, monthStart),
    isToday: dfIsToday(d),
  }));
}

export function groupTasksByDate(tasks: Task[]): Map<string, Task[]> {
  const map = new Map<string, Task[]>();
  for (const t of tasks) {
    if (!map.has(t.date)) map.set(t.date, []);
    map.get(t.date)!.push(t);
  }
  return map;
}

export function groupTestsByDate(tests: TestRecord[]): Map<string, TestRecord[]> {
  const map = new Map<string, TestRecord[]>();
  for (const t of tests) {
    if (!map.has(t.date)) map.set(t.date, []);
    map.get(t.date)!.push(t);
  }
  return map;
}
