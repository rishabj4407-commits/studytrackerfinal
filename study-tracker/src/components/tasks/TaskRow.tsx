import { Check, Copy, Pencil, Trash2, Clock } from "lucide-react";
import { toast } from "sonner";
import { TaskStatusBadge } from "./TaskStatusBadge";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import { deleteTask, duplicateTask, toggleTaskComplete } from "@/lib/tasks";
import { formatDisplayDate } from "@/lib/backlog";
import type { Task } from "@/types";

interface TaskRowProps {
  task: Task;
  onEdit: (task: Task) => void;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
}

export function TaskRow({ task, onEdit, selectable, selected, onToggleSelect }: TaskRowProps) {
  const isDone = task.status === "completed";

  async function handleDelete() {
    if (!confirm(`Delete "${task.lectureOrTask}"? This can't be undone.`)) return;
    await deleteTask(task.id);
    toast.success("Task deleted");
  }

  async function handleDuplicate() {
    await duplicateTask(task.id);
    toast.success("Task duplicated");
  }

  return (
    <div className="glass glass-hover flex items-start gap-3 rounded-xl p-3 sm:items-center">
      {selectable && (
        <input
          type="checkbox"
          checked={!!selected}
          onChange={() => onToggleSelect?.(task.id)}
          aria-label={`Select "${task.lectureOrTask}"`}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-glass-border accent-amber-500 sm:mt-0"
        />
      )}
      <button
        onClick={() => toggleTaskComplete(task.id)}
        aria-label={isDone ? "Mark as pending" : "Mark as completed"}
        className={cn(
          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors sm:mt-0",
          isDone ? "border-success bg-success/20 text-success" : "border-glass-border text-transparent hover:border-lamp"
        )}
      >
        <Check className="h-3.5 w-3.5" />
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn("text-sm font-medium text-text-primary", isDone && "line-through opacity-60")}>
            {task.lectureOrTask}
          </span>
          <TaskStatusBadge task={task} />
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-text-muted">
          <Badge variant="indigo">{task.subject}</Badge>
          {task.chapter && <span className="truncate">{task.chapter}</span>}
          <span>·</span>
          <span>{formatDisplayDate(task.date)}</span>
          {task.durationMinutes > 0 && (
            <>
              <span>·</span>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" /> {task.durationMinutes}m
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex shrink-0 gap-1">
        <button
          onClick={() => onEdit(task)}
          className="rounded-lg p-2 text-text-faint hover:bg-glass-fill hover:text-text-primary"
          aria-label="Edit task"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={handleDuplicate}
          className="rounded-lg p-2 text-text-faint hover:bg-glass-fill hover:text-text-primary"
          aria-label="Duplicate task"
        >
          <Copy className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={handleDelete}
          className="rounded-lg p-2 text-text-faint hover:bg-danger/10 hover:text-danger"
          aria-label="Delete task"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
