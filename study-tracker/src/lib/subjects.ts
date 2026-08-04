import { db } from "@/lib/db";
import { uid, nowIso } from "@/lib/utils";
import { recordCommand } from "@/lib/history";
import type { Subject } from "@/types";

// A rotating palette so newly-created subjects get a readable,
// distinct color without the user having to pick one immediately.
const PALETTE = [
  "#F5A623", // lamp
  "#6366F1", // indigo
  "#34D399", // success
  "#F87171", // danger
  "#60A5FA", // sky
  "#C084FC", // violet
  "#FB923C", // orange
  "#2DD4BF", // teal
];

export async function nextSubjectColor(): Promise<string> {
  const count = await db.subjects.count();
  return PALETTE[count % PALETTE.length];
}

// Used internally by task/test creation to auto-create a subject the
// person just typed — deliberately NOT recorded in undo/redo history,
// since it's an implicit side effect, not something the person
// consciously chose to do (that would spam history with a "subject
// added" entry every time someone types a new subject name on a task).
export async function getOrCreateSubject(name: string): Promise<Subject> {
  const trimmed = name.trim();
  const existing = await db.subjects.where("name").equalsIgnoreCase(trimmed).first();
  if (existing) return existing;

  const subject: Subject = {
    id: uid(),
    name: trimmed,
    color: await nextSubjectColor(),
    createdAt: nowIso(),
  };
  await db.subjects.put(subject);
  return subject;
}

// Explicit add from the Subject Manager UI — this one IS recorded.
export async function addSubject(name: string, color?: string): Promise<Subject> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Subject name can't be empty.");
  const existing = await db.subjects.where("name").equalsIgnoreCase(trimmed).first();
  if (existing) return existing;

  const subject: Subject = {
    id: uid(),
    name: trimmed,
    color: color ?? (await nextSubjectColor()),
    createdAt: nowIso(),
  };
  await db.subjects.put(subject);

  await recordCommand({
    entityType: "subject",
    label: `Added subject "${subject.name}"`,
    subjectName: subject.name,
    undo: { op: "subjects.remove", args: { id: subject.id } },
    redo: { op: "subjects.put", args: subject },
  });

  return subject;
}

// Renames a subject and cascades the change to every task/test that
// references the old name, in a single transaction — this is what
// makes the rename "global" instead of orphaning existing records.
// Undo/redo reuse the same cascade op in both directions (old name vs
// new name), since only the affected id lists + target name change.
export async function renameSubjectGlobally(subjectId: string, newName: string): Promise<void> {
  const trimmed = newName.trim();
  if (!trimmed) throw new Error("Subject name can't be empty.");

  let previousName = trimmed;
  let affectedTaskIds: string[] = [];
  let affectedTestIds: string[] = [];

  await db.transaction("rw", db.subjects, db.tasks, db.tests, async () => {
    const subject = await db.subjects.get(subjectId);
    if (!subject) throw new Error("Subject not found.");
    const oldName = subject.name;
    if (oldName === trimmed) return;
    previousName = oldName;

    await db.subjects.update(subjectId, { name: trimmed });

    const affectedTasks = await db.tasks.where("subject").equals(oldName).toArray();
    affectedTaskIds = affectedTasks.map((t) => t.id);
    await Promise.all(
      affectedTasks.map((t) => db.tasks.update(t.id, { subject: trimmed, updatedAt: nowIso() }))
    );

    const affectedTests = await db.tests.where("subject").equals(oldName).toArray();
    affectedTestIds = affectedTests.map((t) => t.id);
    await Promise.all(affectedTests.map((t) => db.tests.update(t.id, { subject: trimmed })));
  });

  if (previousName !== trimmed) {
    await recordCommand({
      entityType: "subject",
      label: `Renamed subject "${previousName}" to "${trimmed}"`,
      subjectName: trimmed,
      undo: {
        op: "subjects.renameCascade",
        args: { subjectId, name: previousName, affectedTaskIds, affectedTestIds },
      },
      redo: {
        op: "subjects.renameCascade",
        args: { subjectId, name: trimmed, affectedTaskIds, affectedTestIds },
      },
    });
  }
}

export async function updateSubjectColor(subjectId: string, color: string): Promise<void> {
  await db.subjects.update(subjectId, { color });
}

// Deletes a subject. Tasks referencing it are left as-is (their
// `subject` string simply becomes an orphaned label) — safer default
// than silently deleting someone's study history.
export async function deleteSubject(subjectId: string): Promise<void> {
  const subject = await db.subjects.get(subjectId);
  if (!subject) return;
  await db.subjects.delete(subjectId);

  await recordCommand({
    entityType: "subject",
    label: `Deleted subject "${subject.name}"`,
    subjectName: subject.name,
    undo: { op: "subjects.put", args: subject },
    redo: { op: "subjects.remove", args: { id: subjectId } },
  });
}

export async function listSubjects(): Promise<Subject[]> {
  return db.subjects.orderBy("name").toArray();
}
