import { db } from "@/lib/db";
import { uid } from "@/lib/utils";
import { getOrCreateSubject } from "@/lib/subjects";
import { recordCommand } from "@/lib/history";
import { todayIso } from "@/lib/backlog";
import type { TestRecord } from "@/types";

export interface TestInput {
  name: string;
  subject: string;
  date: string;
  maxMarks: number;
  targetMarks: number;
  obtainedMarks: number | null;
  timeTakenMinutes: number | null;
  remarks: string;
}

function deriveStoredStatus(input: TestInput): TestRecord["status"] {
  if (input.obtainedMarks !== null) return "completed";
  return input.date < todayIso() ? "missed" : "upcoming";
}

export async function addTest(input: TestInput): Promise<TestRecord> {
  await getOrCreateSubject(input.subject);
  const test: TestRecord = {
    id: uid(),
    name: input.name.trim(),
    subject: input.subject.trim(),
    date: input.date,
    maxMarks: input.maxMarks,
    targetMarks: input.targetMarks,
    obtainedMarks: input.obtainedMarks,
    timeTakenMinutes: input.timeTakenMinutes,
    remarks: input.remarks.trim(),
    status: deriveStoredStatus(input),
  };
  await db.tests.put(test);

  await recordCommand({
    entityType: "test",
    label: `Scheduled test "${test.name}"`,
    subjectName: test.subject,
    lectureName: test.name,
    undo: { op: "tests.remove", args: { id: test.id } },
    redo: { op: "tests.put", args: test },
  });

  return test;
}

export async function updateTest(id: string, patch: Partial<TestInput>): Promise<void> {
  if (patch.subject) await getOrCreateSubject(patch.subject);
  const existing = await db.tests.get(id);
  if (!existing) return;
  const merged: TestInput = {
    name: patch.name ?? existing.name,
    subject: patch.subject ?? existing.subject,
    date: patch.date ?? existing.date,
    maxMarks: patch.maxMarks ?? existing.maxMarks,
    targetMarks: patch.targetMarks ?? existing.targetMarks,
    obtainedMarks: patch.obtainedMarks !== undefined ? patch.obtainedMarks : existing.obtainedMarks,
    timeTakenMinutes: patch.timeTakenMinutes !== undefined ? patch.timeTakenMinutes : existing.timeTakenMinutes,
    remarks: patch.remarks ?? existing.remarks,
  };
  const newStatus = deriveStoredStatus(merged);
  await db.tests.update(id, { ...merged, status: newStatus });

  const previousChanges = {
    name: existing.name,
    subject: existing.subject,
    date: existing.date,
    maxMarks: existing.maxMarks,
    targetMarks: existing.targetMarks,
    obtainedMarks: existing.obtainedMarks,
    timeTakenMinutes: existing.timeTakenMinutes,
    remarks: existing.remarks,
    status: existing.status,
  };

  await recordCommand({
    entityType: "test",
    label: `Edited test "${merged.name}"`,
    subjectName: merged.subject,
    lectureName: merged.name,
    undo: { op: "tests.patch", args: { id, changes: previousChanges } },
    redo: { op: "tests.patch", args: { id, changes: { ...merged, status: newStatus } } },
  });
}

export async function deleteTest(id: string): Promise<void> {
  const test = await db.tests.get(id);
  if (!test) return;
  await db.tests.delete(id);

  await recordCommand({
    entityType: "test",
    label: `Deleted test "${test.name}"`,
    subjectName: test.subject,
    lectureName: test.name,
    undo: { op: "tests.put", args: test },
    redo: { op: "tests.remove", args: { id } },
  });
}

export async function duplicateTest(id: string): Promise<TestRecord | undefined> {
  const original = await db.tests.get(id);
  if (!original) return undefined;
  const copy: TestRecord = {
    ...original,
    id: uid(),
    obtainedMarks: null,
    timeTakenMinutes: null,
    status: "upcoming",
  };
  await db.tests.put(copy);

  await recordCommand({
    entityType: "test",
    label: `Duplicated test "${copy.name}" as a retake`,
    subjectName: copy.subject,
    lectureName: copy.name,
    undo: { op: "tests.remove", args: { id: copy.id } },
    redo: { op: "tests.put", args: copy },
  });

  return copy;
}

// Quick action for recording a result on an already-scheduled test.
export async function recordTestResult(
  id: string,
  obtainedMarks: number,
  timeTakenMinutes: number | null
): Promise<void> {
  const existing = await db.tests.get(id);
  if (!existing) return;
  const previous = {
    obtainedMarks: existing.obtainedMarks,
    timeTakenMinutes: existing.timeTakenMinutes,
    status: existing.status,
  };
  const next = { obtainedMarks, timeTakenMinutes, status: "completed" as const };

  await db.tests.update(id, next);

  await recordCommand({
    entityType: "test",
    label: `Recorded result for "${existing.name}": ${obtainedMarks}/${existing.maxMarks}`,
    subjectName: existing.subject,
    lectureName: existing.name,
    undo: { op: "tests.patch", args: { id, changes: previous } },
    redo: { op: "tests.patch", args: { id, changes: next } },
  });
}
