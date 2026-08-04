import { db } from "@/lib/db";
import { uid, nowIso } from "@/lib/utils";
import { getOrCreateSubject } from "@/lib/subjects";
import { recordCommand } from "@/lib/history";
import type { Task, TaskStatus } from "@/types";

export interface TaskInput {
  subject: string;
  chapter: string;
  lectureOrTask: string;
  date: string;
  durationMinutes: number;
  notes: string;
  status?: TaskStatus;
}

export async function addTask(input: TaskInput): Promise<Task> {
  await getOrCreateSubject(input.subject);
  const now = nowIso();
  const status = input.status ?? "pending";
  const task: Task = {
    id: uid(),
    subject: input.subject.trim(),
    chapter: input.chapter.trim(),
    lectureOrTask: input.lectureOrTask.trim(),
    date: input.date,
    status,
    durationMinutes: input.durationMinutes,
    notes: input.notes.trim(),
    createdAt: now,
    updatedAt: now,
    completedAt: status === "completed" ? now : undefined,
  };
  await db.tasks.put(task);

  await recordCommand({
    entityType: "task",
    label: `Added "${task.lectureOrTask}"`,
    subjectName: task.subject,
    lectureName: task.lectureOrTask,
    undo: { op: "tasks.remove", args: { id: task.id } },
    redo: { op: "tasks.put", args: task },
  });

  return task;
}

export async function updateTask(id: string, patch: Partial<TaskInput>): Promise<void> {
  if (patch.subject) await getOrCreateSubject(patch.subject);
  const existing = await db.tasks.get(id);
  if (!existing) return;

  const extra: Partial<Task> = {};
  if (patch.status) {
    extra.completedAt = patch.status === "completed" ? nowIso() : undefined;
  }

  const changedKeys = Object.keys({ ...patch, ...extra }) as (keyof Task)[];
  const previousValues: Partial<Task> = {};
  for (const key of changedKeys) {
    (previousValues as Record<string, unknown>)[key] = existing[key];
  }
  const newValues: Partial<Task> = { ...patch, ...extra };

  await db.tasks.update(id, { ...newValues, updatedAt: nowIso() });

  await recordCommand({
    entityType: "task",
    label: `Edited "${existing.lectureOrTask}"`,
    subjectName: patch.subject ?? existing.subject,
    lectureName: patch.lectureOrTask ?? existing.lectureOrTask,
    undo: { op: "tasks.patch", args: { id, changes: previousValues } },
    redo: { op: "tasks.patch", args: { id, changes: newValues } },
  });
}

export async function deleteTask(id: string): Promise<void> {
  const task = await db.tasks.get(id);
  if (!task) return;
  await db.tasks.delete(id);

  await recordCommand({
    entityType: "task",
    label: `Deleted "${task.lectureOrTask}"`,
    subjectName: task.subject,
    lectureName: task.lectureOrTask,
    undo: { op: "tasks.put", args: task },
    redo: { op: "tasks.remove", args: { id } },
  });
}

export async function duplicateTask(id: string): Promise<Task | undefined> {
  const original = await db.tasks.get(id);
  if (!original) return undefined;
  const now = nowIso();
  const copy: Task = {
    ...original,
    id: uid(),
    status: "pending",
    completedAt: undefined,
    createdAt: now,
    updatedAt: now,
  };
  await db.tasks.put(copy);

  await recordCommand({
    entityType: "task",
    label: `Duplicated "${copy.lectureOrTask}"`,
    subjectName: copy.subject,
    lectureName: copy.lectureOrTask,
    undo: { op: "tasks.remove", args: { id: copy.id } },
    redo: { op: "tasks.put", args: copy },
  });

  return copy;
}

export async function toggleTaskComplete(id: string): Promise<void> {
  const task = await db.tasks.get(id);
  if (!task) return;
  const nowCompleting = task.status !== "completed";
  const previous = { status: task.status, completedAt: task.completedAt };
  const next = {
    status: (nowCompleting ? "completed" : "pending") as TaskStatus,
    completedAt: nowCompleting ? nowIso() : undefined,
  };

  await db.tasks.update(id, { ...next, updatedAt: nowIso() });

  await recordCommand({
    entityType: "task",
    label: `${nowCompleting ? "Completed" : "Reopened"} "${task.lectureOrTask}"`,
    subjectName: task.subject,
    lectureName: task.lectureOrTask,
    undo: { op: "tasks.patch", args: { id, changes: previous } },
    redo: { op: "tasks.patch", args: { id, changes: next } },
  });
}

export async function bulkAddTasks(inputs: TaskInput[]): Promise<number> {
  const now = nowIso();
  const subjectNames = Array.from(new Set(inputs.map((i) => i.subject.trim()).filter(Boolean)));
  await Promise.all(subjectNames.map((name) => getOrCreateSubject(name)));

  const tasks: Task[] = inputs.map((input) => {
    const status = input.status ?? "pending";
    return {
      id: uid(),
      subject: input.subject.trim(),
      chapter: input.chapter.trim(),
      lectureOrTask: input.lectureOrTask.trim(),
      date: input.date,
      status,
      durationMinutes: input.durationMinutes,
      notes: input.notes.trim(),
      createdAt: now,
      updatedAt: now,
      completedAt: status === "completed" ? now : undefined,
    };
  });

  await db.tasks.bulkPut(tasks);

  await recordCommand({
    entityType: "task",
    label: `Imported ${tasks.length} task${tasks.length === 1 ? "" : "s"} from Excel`,
    undo: { op: "tasks.removeMany", args: { ids: tasks.map((t) => t.id) } },
    redo: { op: "tasks.putMany", args: tasks },
  });

  return tasks.length;
}

export async function bulkDeleteTasks(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;
  const deleted = await db.tasks.bulkGet(ids);
  const existing = deleted.filter((t): t is Task => !!t);
  await db.tasks.bulkDelete(ids);

  await recordCommand({
    entityType: "task",
    label: `Deleted ${existing.length} task${existing.length === 1 ? "" : "s"}`,
    undo: { op: "tasks.putMany", args: existing },
    redo: { op: "tasks.removeMany", args: { ids } },
  });

  return ids.length;
}

export async function deleteAllTasks(): Promise<number> {
  const all = await db.tasks.toArray();
  await db.tasks.clear();

  await recordCommand({
    entityType: "task",
    label: `Deleted all ${all.length} task${all.length === 1 ? "" : "s"}`,
    undo: { op: "tasks.putMany", args: all },
    redo: { op: "tasks.removeMany", args: { ids: all.map((t) => t.id) } },
  });

  return all.length;
}
