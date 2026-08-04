import { format, parseISO } from "date-fns";
import type { TestRecord, TestStatus } from "@/types";

export function getEffectiveTestStatus(test: TestRecord): TestStatus {
  if (test.obtainedMarks !== null) return "completed";
  const today = new Date().toISOString().slice(0, 10);
  return test.date < today ? "missed" : "upcoming";
}

export function getTestPercent(test: TestRecord): number | null {
  if (test.obtainedMarks === null || test.maxMarks === 0) return null;
  return Math.round((test.obtainedMarks / test.maxMarks) * 1000) / 10;
}

export interface TestAnalytics {
  count: number;
  averagePercent: number | null;
  highestPercent: number | null;
  lowestPercent: number | null;
  passPercent: number | null; // % of completed tests where obtained >= target
}

export function getTestAnalytics(tests: TestRecord[]): TestAnalytics {
  const completed = tests.filter((t) => t.obtainedMarks !== null);
  if (completed.length === 0) {
    return { count: 0, averagePercent: null, highestPercent: null, lowestPercent: null, passPercent: null };
  }
  const percents = completed.map((t) => getTestPercent(t) as number);
  const passed = completed.filter((t) => (t.obtainedMarks as number) >= t.targetMarks).length;

  return {
    count: completed.length,
    averagePercent: Math.round((percents.reduce((a, b) => a + b, 0) / percents.length) * 10) / 10,
    highestPercent: Math.max(...percents),
    lowestPercent: Math.min(...percents),
    passPercent: Math.round((passed / completed.length) * 100),
  };
}

export interface TrendPoint {
  label: string;
  date: string;
  percent: number;
  name: string;
}

// Chronological marks-over-time, for an improvement-trend line chart.
export function getImprovementTrend(tests: TestRecord[]): TrendPoint[] {
  return tests
    .filter((t) => t.obtainedMarks !== null)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((t) => ({
      label: format(parseISO(t.date), "MMM d"),
      date: t.date,
      percent: getTestPercent(t) as number,
      name: t.name,
    }));
}

export interface SubjectTestRow {
  subject: string;
  averagePercent: number;
  count: number;
}

export function getSubjectTestBreakdown(tests: TestRecord[]): SubjectTestRow[] {
  const bySubject = new Map<string, number[]>();
  for (const t of tests) {
    const percent = getTestPercent(t);
    if (percent === null) continue;
    if (!bySubject.has(t.subject)) bySubject.set(t.subject, []);
    bySubject.get(t.subject)!.push(percent);
  }
  return Array.from(bySubject.entries())
    .map(([subject, percents]) => ({
      subject,
      averagePercent: Math.round((percents.reduce((a, b) => a + b, 0) / percents.length) * 10) / 10,
      count: percents.length,
    }))
    .sort((a, b) => b.averagePercent - a.averagePercent);
}
