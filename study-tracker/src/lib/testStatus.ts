import { parseISO, startOfDay } from "date-fns";
import type { TestRecord } from "@/types";

export type EffectiveTestStatus = "completed" | "missed" | "upcoming";

// "Missed" is derived, not stored: a test is missed once its date has
// passed with no result recorded — same pattern as task backlog
// detection, so the two modules feel consistent.
export function getEffectiveTestStatus(test: TestRecord): EffectiveTestStatus {
  if (test.status === "completed" || test.obtainedMarks !== null) return "completed";
  const isPast = startOfDay(parseISO(test.date)) < startOfDay(new Date());
  return isPast ? "missed" : "upcoming";
}

export function getTestPercent(test: TestRecord): number | null {
  if (test.obtainedMarks === null || test.maxMarks === 0) return null;
  return Math.round((test.obtainedMarks / test.maxMarks) * 100);
}
