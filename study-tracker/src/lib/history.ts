import { db } from "@/lib/db";
import { nowIso } from "@/lib/utils";
import type { Task, Subject, TestRecord, AppSettings, CommandEntry, HistoryPayload } from "@/types";

const MAX_HISTORY = 50;

// Records one undoable action. Any "redo branch" beyond the current
// cursor (left over from a previous undo) is discarded first — this
// is standard undo/redo semantics: doing something new after undoing
// abandons the old future, same as Word/Photoshop/etc.
export async function recordCommand(entry: Omit<CommandEntry, "seq" | "timestamp">): Promise<void> {
  const settings = await db.settings.get("app-settings");
  const cursor = settings?.historyCursorSeq ?? 0;

  await db.commandHistory.where("seq").above(cursor).delete();

  const seq = await db.commandHistory.add({ ...entry, timestamp: nowIso() } as CommandEntry);
  await db.settings.update("app-settings", { historyCursorSeq: seq });

  const count = await db.commandHistory.count();
  if (count > MAX_HISTORY) {
    const oldest = await db.commandHistory.orderBy("seq").limit(count - MAX_HISTORY).toArray();
    await db.commandHistory.bulkDelete(oldest.map((e) => e.seq!));
  }
}

// The generic op executor — every undo/redo, and history "restore",
// funnels through this. Kept intentionally small: 11 primitives cover
// every domain (tasks/subjects/tests/planner/settings/imports) because
// bulk and cascading actions (redistribute, rename, bulk delete/import)
// decompose into these same put/remove/patch building blocks.
async function applyPayload(payload: HistoryPayload): Promise<void> {
  switch (payload.op) {
    case "tasks.put":
      await db.tasks.put(payload.args as Task);
      return;
    case "tasks.putMany":
      await db.tasks.bulkPut(payload.args as Task[]);
      return;
    case "tasks.remove":
      await db.tasks.delete((payload.args as { id: string }).id);
      return;
    case "tasks.removeMany":
      await db.tasks.bulkDelete((payload.args as { ids: string[] }).ids);
      return;
    case "tasks.patch": {
      const { id, changes } = payload.args as { id: string; changes: Partial<Task> };
      await db.tasks.update(id, changes);
      return;
    }
    case "tasks.patchMany": {
      const { changes } = payload.args as { changes: { id: string; changes: Partial<Task> }[] };
      await Promise.all(changes.map((c) => db.tasks.update(c.id, c.changes)));
      return;
    }
    case "subjects.put":
      await db.subjects.put(payload.args as Subject);
      return;
    case "subjects.remove":
      await db.subjects.delete((payload.args as { id: string }).id);
      return;
    case "subjects.renameCascade": {
      const { subjectId, name, affectedTaskIds, affectedTestIds } = payload.args as {
        subjectId: string;
        name: string;
        affectedTaskIds: string[];
        affectedTestIds: string[];
      };
      await db.subjects.update(subjectId, { name });
      await Promise.all(affectedTaskIds.map((id) => db.tasks.update(id, { subject: name })));
      await Promise.all(affectedTestIds.map((id) => db.tests.update(id, { subject: name })));
      return;
    }
    case "tests.put":
      await db.tests.put(payload.args as TestRecord);
      return;
    case "tests.remove":
      await db.tests.delete((payload.args as { id: string }).id);
      return;
    case "tests.patch": {
      const { id, changes } = payload.args as { id: string; changes: Partial<TestRecord> };
      await db.tests.update(id, changes);
      return;
    }
    case "settings.patch":
      await db.settings.update("app-settings", payload.args as Partial<AppSettings>);
      return;
  }
}

// Returns the label of what was undone, or null if there was nothing to undo.
export async function undo(): Promise<string | null> {
  const settings = await db.settings.get("app-settings");
  const cursor = settings?.historyCursorSeq ?? 0;
  if (cursor === 0) return null;

  const entry = await db.commandHistory.get(cursor);
  if (!entry) return null;

  await applyPayload(entry.undo);

  const prev = await db.commandHistory.where("seq").below(cursor).last();
  await db.settings.update("app-settings", { historyCursorSeq: prev?.seq ?? 0 });

  return entry.label;
}

// Returns the label of what was redone, or null if there was nothing to redo.
export async function redo(): Promise<string | null> {
  const settings = await db.settings.get("app-settings");
  const cursor = settings?.historyCursorSeq ?? 0;

  const next = await db.commandHistory.where("seq").above(cursor).first();
  if (!next) return null;

  await applyPayload(next.redo);
  await db.settings.update("app-settings", { historyCursorSeq: next.seq! });

  return next.label;
}

// Used by Settings → Action History's "Restore" button: walks the
// cursor to a specific point in history (undoing or redoing however
// many steps it takes), rather than requiring the person to click
// Undo/Redo repeatedly themselves.
export async function restoreToSeq(targetSeq: number): Promise<void> {
  let guard = 0;
  while (guard < MAX_HISTORY + 5) {
    const settings = await db.settings.get("app-settings");
    const cursor = settings?.historyCursorSeq ?? 0;
    if (cursor === targetSeq) return;
    const result = cursor > targetSeq ? await undo() : await redo();
    if (result === null) return;
    guard++;
  }
}
