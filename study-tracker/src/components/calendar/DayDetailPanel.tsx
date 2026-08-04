import { Check, ClipboardCheck } from "lucide-react";
import { TaskStatusBadge } from "@/components/tasks/TaskStatusBadge";
import { TestStatusBadge } from "@/components/tests/TestStatusBadge";
import { toggleTaskComplete } from "@/lib/tasks";
import { formatDisplayDate } from "@/lib/backlog";
import { cn } from "@/lib/utils";
import type { Task, TestRecord } from "@/types";

interface DayDetailPanelProps {
  date: string;
  tasks: Task[];
  tests: TestRecord[];
}

export function DayDetailPanel({ date, tasks, tests }: DayDetailPanelProps) {
  const isEmpty = tasks.length === 0 && tests.length === 0;

  return (
    <div>
      <p className="mb-3 text-sm font-medium text-text-primary">{formatDisplayDate(date)}</p>

      {isEmpty && <p className="py-6 text-center text-sm text-text-muted">Nothing scheduled this day.</p>}

      {tasks.length > 0 && (
        <div className="mb-4 space-y-2">
          {tasks.map((task) => {
            const isDone = task.status === "completed";
            return (
              <div
                key={task.id}
                className="flex items-center gap-2.5 rounded-xl border border-glass-border bg-ink-900/30 px-3 py-2"
              >
                <button
                  onClick={() => toggleTaskComplete(task.id)}
                  aria-label={isDone ? "Mark as pending" : "Mark as completed"}
                  className={cn(
                    "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                    isDone
                      ? "border-success bg-success/20 text-success"
                      : "border-glass-border text-transparent hover:border-lamp"
                  )}
                >
                  <Check className="h-2.5 w-2.5" />
                </button>
                <span className={cn("min-w-0 flex-1 truncate text-sm text-text-primary", isDone && "line-through opacity-60")}>
                  {task.lectureOrTask}
                </span>
                <TaskStatusBadge task={task} />
              </div>
            );
          })}
        </div>
      )}

      {tests.length > 0 && (
        <div className="space-y-2">
          {tests.map((test) => (
            <div
              key={test.id}
              className="flex items-center gap-2.5 rounded-xl border border-glass-border bg-ink-900/30 px-3 py-2"
            >
              <ClipboardCheck className="h-3.5 w-3.5 shrink-0 text-indigo-soft" strokeWidth={1.75} />
              <span className="min-w-0 flex-1 truncate text-sm text-text-primary">{test.name}</span>
              <TestStatusBadge test={test} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
