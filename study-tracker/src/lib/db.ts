import Dexie, { type Table } from "dexie";
import type { Task, Subject, TestRecord, AppSettings, ActivityLogEntry, CommandEntry } from "@/types";
import { uid, nowIso } from "@/lib/utils";

// PrepPilotDB — the single source of truth for all app data.
// Everything the app renders is read from here; there is no network
// dependency for data at all, which is what makes offline mode work.
//
// Auto-save architecture (used from Phase 2 onward):
//   Every mutation (add/edit/delete/complete) writes straight to the
//   relevant Dexie table via a `db.<table>.put(...)` call inside the
//   store action that performs it — there is no separate "save" step
//   or dirty-state to flush. Because IndexedDB writes are transactional
//   and local, this is effectively instant and crash-safe.
class PrepPilotDB extends Dexie {
  tasks!: Table<Task, string>;
  subjects!: Table<Subject, string>;
  tests!: Table<TestRecord, string>;
  settings!: Table<AppSettings, string>;
  activityLog!: Table<ActivityLogEntry, string>;
  commandHistory!: Table<CommandEntry, number>;

  constructor() {
    // NOTE: kept as the original physical database name (predating the
    // PrepPilot rebrand) on purpose — renaming it would silently start
    // everyone on a brand-new empty database and orphan anything
    // already saved in a browser under the old name. This string is
    // never shown to the user; only the "PrepPilotDB" class name and
    // the on-screen branding changed.
    super("study-tracker-db");

    this.version(1).stores({
      // Indexes chosen for the query patterns Phase 2+ will need:
      // by-subject filters, by-date sorting, by-status filtering.
      tasks: "id, subject, date, status, chapter, createdAt",
      subjects: "id, name",
      tests: "id, subject, date, status",
      settings: "id",
      activityLog: "id, timestamp",
    });

    // v2: adds the Undo/Redo command log. `seq` is an auto-incrementing
    // primary key — it's the ordering/position used by the undo/redo
    // cursor (see src/lib/history.ts, AppSettings.historyCursorSeq),
    // and stays valid even after old entries are trimmed since Dexie's
    // auto-increment counter never reuses values.
    this.version(2).stores({
      tasks: "id, subject, date, status, chapter, createdAt",
      subjects: "id, name",
      tests: "id, subject, date, status",
      settings: "id",
      activityLog: "id, timestamp",
      commandHistory: "++seq, timestamp, entityType",
    });
  }
}

export const db = new PrepPilotDB();

// Ensures a single settings row always exists so the UI never has to
// null-check it. Safe to call repeatedly (idempotent).
export async function ensureDefaultSettings(): Promise<AppSettings> {
  const existing = await db.settings.get("app-settings");
  if (existing) {
    // Backfill fields added after this user's settings row was first
    // created (Dexie doesn't retroactively add object fields on a
    // schema version bump — only new *tables*/indexes get added).
    const patch: Partial<AppSettings> = {};
    if (existing.historyCursorSeq === undefined) patch.historyCursorSeq = 0;
    if (Object.keys(patch).length > 0) await db.settings.update("app-settings", patch);
    return { ...existing, ...patch };
  }

  const defaults: AppSettings = {
    id: "app-settings",
    dashboardTitle: "PrepPilot",
    dailyTargetTasks: 5,
    defaultStudyDurationMinutes: 45,
    motivationQuotesEnabled: true,
    theme: "dark",
    quoteDeckRemaining: [],
    quoteLastDate: null,
    quoteLastIndex: null,
    historyCursorSeq: 0,
  };
  await db.settings.put(defaults);
  return defaults;
}

export async function updateSettings(patch: Partial<AppSettings>): Promise<void> {
  await db.settings.update("app-settings", patch);
}

// Lightweight, best-effort activity log — superseded by the
// commandHistory-backed Action History (src/lib/history.ts) but left
// harmless/unused rather than risking a Dexie table-drop migration.
export async function logActivity(message: string): Promise<void> {
  try {
    await db.activityLog.put({ id: uid(), message, timestamp: nowIso() });
    const count = await db.activityLog.count();
    if (count > 200) {
      const oldest = await db.activityLog.orderBy("timestamp").limit(count - 200).toArray();
      await db.activityLog.bulkDelete(oldest.map((e) => e.id));
    }
  } catch {
    // best-effort only
  }
}
