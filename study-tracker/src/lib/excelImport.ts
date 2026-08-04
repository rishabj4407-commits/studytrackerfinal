import * as XLSX from "xlsx";
import { format, isValid, parse as parseDate } from "date-fns";
import { todayIso } from "@/lib/backlog";
import type { TaskInput } from "@/lib/tasks";
import type { TaskStatus } from "@/types";

// Column headers are matched case-insensitively and with common
// separator variants, since real-world spreadsheets are inconsistent
// (e.g. "Lecture / Task", "Lecture/Task", "lecture_task").
const HEADER_ALIASES: Record<string, keyof TaskInput | "status"> = {
  subject: "subject",
  chapter: "chapter",
  "lecture / task": "lectureOrTask",
  "lecture/task": "lectureOrTask",
  "lecture task": "lectureOrTask",
  "lecture code": "lectureOrTask",
  lecture: "lectureOrTask",
  task: "lectureOrTask",
  date: "date",
  status: "status",
  duration: "durationMinutes",
  "duration (min)": "durationMinutes",
  "duration(min)": "durationMinutes",
  notes: "notes",
  note: "notes",
};

function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/\s+/g, " ");
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Converts a parsed value to yyyy-MM-dd, or null if it couldn't be
 * confidently parsed (the caller treats null as an invalid-date row
 * rather than silently defaulting to today, which was the source of
 * "2 Aug becomes some other date" reports).
 *
 * Two timezone/format bugs fixed here:
 * 1. Date instances from SheetJS (cellDates: true) represent date-only
 *    cells as UTC midnight. Formatting them with a *local*-timezone
 *    formatter can shift the calendar day by one in some timezones.
 *    Fixed by reading UTC year/month/day directly instead of using a
 *    local-time formatter.
 * 2. Slash-separated string dates ("02/08/2025") are ambiguous between
 *    DD/MM/YYYY and MM/DD/YYYY. This app's audience is primarily
 *    India, so DD/MM/YYYY is tried first — "02/08/2025" now correctly
 *    resolves to 2 Aug, not Feb 8.
 */
function toIsoDate(value: unknown): string | null {
  if (value instanceof Date) {
    if (!isValid(value)) return null;
    return `${value.getUTCFullYear()}-${pad2(value.getUTCMonth() + 1)}-${pad2(value.getUTCDate())}`;
  }

  if (typeof value === "number") {
    // Excel serial date (days since 1899-12-30). Cells formatted as
    // dates are normally already converted to JS Date objects above
    // (cellDates: true) — this only runs for stray numeric cells.
    try {
      const parsed = XLSX.SSF.parse_date_code(value);
      if (parsed) {
        return `${parsed.y}-${pad2(parsed.m)}-${pad2(parsed.d)}`;
      }
    } catch {
      return null;
    }
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;

    // DD/MM/YYYY tried before MM/DD/YYYY — see note above.
    const formats = ["yyyy-MM-dd", "dd/MM/yyyy", "dd-MM-yyyy", "MM/dd/yyyy", "MMM d, yyyy", "d MMM yyyy"];
    for (const fmt of formats) {
      const d = parseDate(trimmed, fmt, new Date());
      if (isValid(d)) return format(d, "yyyy-MM-dd");
    }
    const native = new Date(trimmed);
    if (isValid(native) && trimmed.length >= 6) return format(native, "yyyy-MM-dd");
  }

  return null;
}

function toStatus(value: unknown): TaskStatus {
  const s = String(value ?? "").trim().toLowerCase();
  if (["completed", "done", "complete", "yes"].includes(s)) return "completed";
  return "pending";
}

function toDuration(value: unknown): number {
  const n = typeof value === "number" ? value : parseFloat(String(value ?? "0"));
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

export interface ImportIssue {
  row: number; // 1-indexed, matching spreadsheet row (header excluded)
  reason: "empty-row" | "invalid-subject" | "invalid-date" | "duplicate-lecture-code";
  detail: string;
}

export interface ExcelImportResult {
  rows: TaskInput[];
  issues: ImportIssue[];
  totalRows: number;
}

export async function parseExcelFile(file: File): Promise<ExcelImportResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return { rows: [], issues: [], totalRows: 0 };

  const sheet = workbook.Sheets[sheetName];
  const raw: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });

  const rows: TaskInput[] = [];
  const issues: ImportIssue[] = [];
  const seenLectureCodes = new Map<string, number>(); // key -> first row number seen

  raw.forEach((record, i) => {
    const rowNumber = i + 1;
    const mapped: Partial<TaskInput> = {};
    let dateInvalid = false;

    const allBlank = Object.values(record).every((v) => String(v ?? "").trim() === "");
    if (allBlank) {
      issues.push({ row: rowNumber, reason: "empty-row", detail: "Row is completely empty" });
      return;
    }

    for (const [header, value] of Object.entries(record)) {
      const key = HEADER_ALIASES[normalizeHeader(header)];
      if (!key) continue;
      if (key === "date") {
        const iso = toIsoDate(value);
        if (iso === null && String(value ?? "").trim() !== "") dateInvalid = true;
        mapped.date = iso ?? undefined;
      } else if (key === "status") {
        mapped.status = toStatus(value);
      } else if (key === "durationMinutes") {
        mapped.durationMinutes = toDuration(value);
      } else {
        (mapped as Record<string, unknown>)[key] = String(value ?? "").trim();
      }
    }

    if (!mapped.subject) {
      issues.push({ row: rowNumber, reason: "invalid-subject", detail: "Subject is missing" });
      return;
    }
    if (!mapped.lectureOrTask) {
      issues.push({ row: rowNumber, reason: "empty-row", detail: "Lecture / Task is missing" });
      return;
    }
    if (dateInvalid) {
      issues.push({ row: rowNumber, reason: "invalid-date", detail: "Date couldn't be parsed" });
      return;
    }

    const dupeKey =
  `${mapped.subject.trim().toLowerCase()}::` +
  `${(mapped.chapter ?? "").trim().toLowerCase()}::` +
  `${mapped.lectureOrTask.trim().toLowerCase()}::` +
  `${(mapped.date ?? todayIso()).trim()}`;
    if (seenLectureCodes.has(dupeKey)) {
      issues.push({
        row: rowNumber,
        reason: "duplicate-lecture-code",
        detail: `Duplicate of row ${seenLectureCodes.get(dupeKey)}`,
      });
      return;
    }
    seenLectureCodes.set(dupeKey, rowNumber);

    rows.push({
      subject: mapped.subject,
      chapter: mapped.chapter ?? "",
      lectureOrTask: mapped.lectureOrTask,
      date: mapped.date ?? todayIso(),
      status: mapped.status ?? "pending",
      durationMinutes: mapped.durationMinutes ?? 0,
      notes: mapped.notes ?? "",
    });
  });

  return { rows, issues, totalRows: raw.length };
}
