// Domain types for PrepPilot.
// Phase 1 defines shape only — CRUD/business logic arrives in Phase 2+.

export type TaskStatus = "pending" | "completed" | "backlog";

export interface Task {
  id: string;
  subject: string;
  chapter: string;
  lectureOrTask: string;
  date: string; // ISO date (yyyy-MM-dd)
  status: TaskStatus;
  durationMinutes: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string; // ISO datetime — set when marked completed, cleared otherwise
}

export interface Subject {
  id: string;
  name: string;
  color: string; // hex, used for charts/badges
  createdAt: string;
}

export type TestStatus = "upcoming" | "completed" | "missed";

export interface TestRecord {
  id: string;
  name: string;
  subject: string;
  date: string;
  maxMarks: number;
  targetMarks: number;
  obtainedMarks: number | null;
  timeTakenMinutes: number | null;
  remarks: string;
  status: TestStatus;
}

export interface AppSettings {
  id: "app-settings"; // singleton row
  dashboardTitle: string;
  dailyTargetTasks: number;
  defaultStudyDurationMinutes: number;
  motivationQuotesEnabled: boolean;
  theme: "dark" | "light";
  quoteDeckRemaining: number[]; // shuffled indices not yet shown this cycle
  quoteLastDate: string | null; // yyyy-MM-dd the current daily quote was picked for
  quoteLastIndex: number | null; // index into QUOTES for quoteLastDate
  historyCursorSeq: number; // 0 = nothing active (empty history or fully undone)
}

// --- Undo/Redo command history -------------------------------------
// A command stores the *minimal* data needed to reverse (undo) and
// reapply (redo) one user action — never a full snapshot of the
// database. `op` selects a small, generic, reusable handler (see
// src/lib/history.ts); `args` is whatever that handler needs.
export type HistoryEntityType = "task" | "subject" | "test" | "planner" | "settings";

export interface HistoryPayload {
  op:
    | "tasks.put"
    | "tasks.putMany"
    | "tasks.remove"
    | "tasks.removeMany"
    | "tasks.patch"
    | "tasks.patchMany"
    | "subjects.put"
    | "subjects.remove"
    | "subjects.renameCascade"
    | "tests.put"
    | "tests.remove"
    | "tests.patch"
    | "settings.patch";
  args: unknown;
}

export interface CommandEntry {
  seq?: number; // Dexie auto-increment primary key
  timestamp: string;
  entityType: HistoryEntityType;
  label: string; // human-readable summary, e.g. `Added "Lecture 4"`
  subjectName?: string;
  lectureName?: string;
  undo: HistoryPayload;
  redo: HistoryPayload;
}

export interface ActivityLogEntry {
  id: string;
  message: string;
  timestamp: string;
}
