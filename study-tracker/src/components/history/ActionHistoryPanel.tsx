import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import {
  Search,
  ListChecks,
  Tags,
  ClipboardCheck,
  Wand2,
  Settings as SettingsIcon,
  RotateCcw,
} from "lucide-react";
import { Select, Input } from "@/components/ui/Input";
import { db } from "@/lib/db";
import { restoreToSeq } from "@/lib/history";
import type { CommandEntry, HistoryEntityType } from "@/types";

const ENTITY_ICON: Record<HistoryEntityType, typeof ListChecks> = {
  task: ListChecks,
  subject: Tags,
  test: ClipboardCheck,
  planner: Wand2,
  settings: SettingsIcon,
};

const ENTITY_LABEL: Record<HistoryEntityType, string> = {
  task: "Tasks",
  subject: "Subjects",
  test: "Tests",
  planner: "Planner",
  settings: "Settings",
};

function HistoryRow({ entry, isCurrent, onRestore }: { entry: CommandEntry; isCurrent: boolean; onRestore: () => void }) {
  const Icon = ENTITY_ICON[entry.entityType];
  let when = entry.timestamp;
  try {
    when = format(parseISO(entry.timestamp), "MMM d, yyyy · h:mm a");
  } catch {
    // keep raw timestamp if parsing fails
  }

  return (
    <div className="flex items-center gap-3 rounded-xl border border-glass-border bg-ink-900/30 px-3 py-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-glass-fill">
        <Icon className="h-3.5 w-3.5 text-lamp" strokeWidth={1.75} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-text-primary">{entry.label}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-text-faint">
          {entry.subjectName && <span>{entry.subjectName}</span>}
          {entry.lectureName && <span>· {entry.lectureName}</span>}
          <span>· {when}</span>
        </p>
      </div>
      {isCurrent ? (
        <span className="shrink-0 text-xs text-lamp-soft">Current</span>
      ) : (
        <button
          onClick={onRestore}
          className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-text-faint hover:bg-glass-fill hover:text-text-primary"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Restore
        </button>
      )}
    </div>
  );
}

export function ActionHistoryPanel() {
  const entries = useLiveQuery(() => db.commandHistory.orderBy("seq").reverse().limit(50).toArray(), []) ?? [];
  const settings = useLiveQuery(() => db.settings.get("app-settings"), []);
  const cursor = settings?.historyCursorSeq ?? 0;

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<HistoryEntityType | "all">("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (filter !== "all" && e.entityType !== filter) return false;
      if (!q) return true;
      return (
        e.label.toLowerCase().includes(q) ||
        (e.subjectName ?? "").toLowerCase().includes(q) ||
        (e.lectureName ?? "").toLowerCase().includes(q)
      );
    });
  }, [entries, search, filter]);

  async function handleRestore(seq: number) {
    await restoreToSeq(seq);
    toast.success("Restored to that point in history");
  }

  return (
    <div>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-glass-border bg-ink-900/40 px-3 py-2">
          <Search className="h-4 w-4 shrink-0 text-text-faint" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search history…"
            className="h-auto border-0 bg-transparent p-0 focus:ring-0"
          />
        </div>
        <Select value={filter} onChange={(e) => setFilter(e.target.value as HistoryEntityType | "all")} className="sm:w-40">
          <option value="all">All actions</option>
          {(Object.keys(ENTITY_LABEL) as HistoryEntityType[]).map((k) => (
            <option key={k} value={k}>
              {ENTITY_LABEL[k]}
            </option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <p className="py-8 text-center text-sm text-text-muted">
          {entries.length === 0 ? "No actions recorded yet." : "No matching actions."}
        </p>
      ) : (
        <div className="max-h-96 space-y-2 overflow-y-auto scrollbar-thin pr-1">
          {filtered.map((entry) => (
            <HistoryRow
              key={entry.seq}
              entry={entry}
              isCurrent={entry.seq === cursor}
              onRestore={() => handleRestore(entry.seq!)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
