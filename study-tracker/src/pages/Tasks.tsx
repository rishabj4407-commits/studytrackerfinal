import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { CheckSquare, Download, ListChecks, Plus, Search, Square, Tags, Trash2, Upload } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Select, Input } from "@/components/ui/Input";
import { EmptyState } from "@/components/ui/EmptyState";
import { TaskRow } from "@/components/tasks/TaskRow";
import { TaskFormDialog } from "@/components/tasks/TaskFormDialog";
import { ImportExcelDialog } from "@/components/tasks/ImportExcelDialog";
import { SubjectManagerDialog } from "@/components/tasks/SubjectManagerDialog";
import { db } from "@/lib/db";
import { getEffectiveStatus, type EffectiveStatus } from "@/lib/backlog";
import { exportTasksToExcel } from "@/lib/excelExport";
import { bulkDeleteTasks, deleteAllTasks } from "@/lib/tasks";
import type { Task } from "@/types";

type SortKey = "date-asc" | "date-desc" | "subject" | "status";

const FILTER_OPTIONS: { value: EffectiveStatus | "all"; label: string }[] = [
  { value: "all", label: "All tasks" },
  { value: "today", label: "Today" },
  { value: "upcoming", label: "Upcoming" },
  { value: "backlog", label: "Backlog" },
  { value: "completed", label: "Completed" },
];

export default function Tasks() {
  const tasks = useLiveQuery(() => db.tasks.orderBy("date").reverse().toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.orderBy("name").toArray(), []) ?? [];

  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<EffectiveStatus | "all">("all");
  const [dateFilter, setDateFilter] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("date-desc");

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [subjectsOpen, setSubjectsOpen] = useState(false);

  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let result = tasks.filter((t) => {
      if (subjectFilter !== "all" && t.subject !== subjectFilter) return false;
      if (statusFilter !== "all" && getEffectiveStatus(t) !== statusFilter) return false;
      if (dateFilter && t.date !== dateFilter) return false;
      if (!q) return true;
      // Searches task/lecture name, chapter, subject, and notes —
      // "lecture code" and free-text task name share one field
      // (lectureOrTask), so this covers both.
      return (
        t.lectureOrTask.toLowerCase().includes(q) ||
        t.chapter.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.notes.toLowerCase().includes(q)
      );
    });

    result = [...result].sort((a, b) => {
      switch (sortKey) {
        case "date-asc":
          return a.date.localeCompare(b.date);
        case "date-desc":
          return b.date.localeCompare(a.date);
        case "subject":
          return a.subject.localeCompare(b.subject);
        case "status":
          return getEffectiveStatus(a).localeCompare(getEffectiveStatus(b));
        default:
          return 0;
      }
    });

    return result;
  }, [tasks, search, subjectFilter, statusFilter, dateFilter, sortKey]);

  function openAddDialog() {
    setEditingTask(null);
    setFormOpen(true);
  }

  function openEditDialog(task: Task) {
    setEditingTask(task);
    setFormOpen(true);
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const allFilteredSelected = filtered.length > 0 && filtered.every((t) => selectedIds.has(t.id));

  function handleSelectAllToggle() {
    if (allFilteredSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((t) => t.id)));
    }
  }

  function exitSelectMode() {
    setSelectMode(false);
    setSelectedIds(new Set());
  }

  async function handleDeleteSelected() {
    if (selectedIds.size === 0) return;
    if (!confirm(`Delete ${selectedIds.size} selected task${selectedIds.size === 1 ? "" : "s"}? This can't be undone.`)) return;
    const count = await bulkDeleteTasks(Array.from(selectedIds));
    toast.success(`Deleted ${count} task${count === 1 ? "" : "s"}`);
    exitSelectMode();
  }

  async function handleDeleteAll() {
    if (tasks.length === 0) return;
    if (
      !confirm(
        `Delete ALL ${tasks.length} tasks? This removes every task in PrepPilot and can't be undone.`
      )
    )
      return;
    const count = await deleteAllTasks();
    toast.success(`Deleted all ${count} tasks`);
    exitSelectMode();
  }

  const hasAnyTasks = tasks.length > 0;
  const hasFilteredTasks = filtered.length > 0;

  return (
    <div>
      <PageHeader
        title="Tasks"
        description="Every lecture, chapter, and task lives here."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => setSubjectsOpen(true)}>
              <Tags className="h-4 w-4" /> Subjects
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setImportOpen(true)}>
              <Upload className="h-4 w-4" /> Import
            </Button>
            {hasAnyTasks && (
              <>
                <Button variant="secondary" size="sm" onClick={() => exportTasksToExcel(tasks)}>
                  <Download className="h-4 w-4" /> Export
                </Button>
                <Button
                  variant={selectMode ? "outline" : "secondary"}
                  size="sm"
                  onClick={() => (selectMode ? exitSelectMode() : setSelectMode(true))}
                >
                  <CheckSquare className="h-4 w-4" /> {selectMode ? "Cancel" : "Select"}
                </Button>
              </>
            )}
            <Button size="sm" onClick={openAddDialog}>
              <Plus className="h-4 w-4" /> Add task
            </Button>
          </>
        }
      />

      <Card className="mb-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-xl border border-glass-border bg-ink-900/40 px-3 py-2">
          <Search className="h-4 w-4 shrink-0 text-text-faint" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks, chapters, notes…"
            className="w-full bg-transparent text-sm text-text-primary placeholder:text-text-faint focus:outline-none"
          />
        </div>

        <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="sm:w-40">
          <option value="all">All subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.name}>
              {s.name}
            </option>
          ))}
        </Select>

        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as EffectiveStatus | "all")}
          className="sm:w-36"
        >
          {FILTER_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>

        <Input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="sm:w-40"
          aria-label="Filter by date"
        />
        {dateFilter && (
          <button
            onClick={() => setDateFilter("")}
            className="text-xs text-text-faint hover:text-text-primary"
          >
            Clear date
          </button>
        )}

        <Select value={sortKey} onChange={(e) => setSortKey(e.target.value as SortKey)} className="sm:w-40">
          <option value="date-desc">Newest first</option>
          <option value="date-asc">Oldest first</option>
          <option value="subject">Subject A–Z</option>
          <option value="status">Status</option>
        </Select>
      </Card>

      {selectMode && hasAnyTasks && (
        <Card className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={handleSelectAllToggle}
            className="flex items-center gap-2 text-sm text-text-primary hover:text-lamp-soft"
          >
            {allFilteredSelected ? (
              <CheckSquare className="h-4 w-4 text-lamp" />
            ) : (
              <Square className="h-4 w-4 text-text-faint" />
            )}
            {allFilteredSelected ? "Deselect all" : "Select all"}
            <span className="text-text-faint">({selectedIds.size} selected)</span>
          </button>
          <div className="flex gap-2">
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDeleteSelected}
              disabled={selectedIds.size === 0}
            >
              <Trash2 className="h-4 w-4" /> Delete selected
            </Button>
            <Button variant="outline" size="sm" onClick={handleDeleteAll}>
              Delete all
            </Button>
          </div>
        </Card>
      )}

      {!hasAnyTasks && (
        <EmptyState
          icon={ListChecks}
          title="No tasks yet"
          description="Import an Excel sheet or add your first task to get started."
          action={
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setImportOpen(true)}>
                Import Excel
              </Button>
              <Button size="sm" onClick={openAddDialog}>
                Add task
              </Button>
            </div>
          }
        />
      )}

      {hasAnyTasks && !hasFilteredTasks && (
        <EmptyState icon={Search} title="No matching tasks" description="Try a different search or filter." />
      )}

      {hasFilteredTasks && (
        <div className="space-y-2">
          {filtered.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              onEdit={openEditDialog}
              selectable={selectMode}
              selected={selectedIds.has(task.id)}
              onToggleSelect={toggleSelect}
            />
          ))}
        </div>
      )}

      <TaskFormDialog open={formOpen} onOpenChange={setFormOpen} editingTask={editingTask} />
      <ImportExcelDialog open={importOpen} onOpenChange={setImportOpen} />
      <SubjectManagerDialog open={subjectsOpen} onOpenChange={setSubjectsOpen} />
    </div>
  );
}
