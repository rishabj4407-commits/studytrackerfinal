import { Pencil, Copy, Trash2, Clock, Target } from "lucide-react";
import { toast } from "sonner";
import { TestStatusBadge } from "./TestStatusBadge";
import { Badge } from "@/components/ui/Badge";
import { deleteTest, duplicateTest } from "@/lib/tests";
import { getTestPercent } from "@/lib/testStats";
import { formatDisplayDate } from "@/lib/backlog";
import type { TestRecord } from "@/types";

interface TestRowProps {
  test: TestRecord;
  onEdit: (test: TestRecord) => void;
}

export function TestRow({ test, onEdit }: TestRowProps) {
  const percent = getTestPercent(test);
  const metTarget = test.obtainedMarks !== null && test.obtainedMarks >= test.targetMarks;

  async function handleDelete() {
    if (!confirm(`Delete "${test.name}"? This can't be undone.`)) return;
    await deleteTest(test.id);
    toast.success("Test deleted");
  }

  async function handleDuplicate() {
    await duplicateTest(test.id);
    toast.success("Test duplicated for a retake");
  }

  return (
    <div className="glass glass-hover flex items-start gap-3 rounded-xl p-3 sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-text-primary">{test.name}</span>
          <TestStatusBadge test={test} />
          {percent !== null && (
            <Badge variant={metTarget ? "success" : "danger"}>
              {test.obtainedMarks}/{test.maxMarks} · {percent}%
            </Badge>
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-text-muted">
          <Badge variant="indigo">{test.subject}</Badge>
          <span>{formatDisplayDate(test.date)}</span>
          <span className="flex items-center gap-1">
            <Target className="h-3 w-3" /> Target {test.targetMarks}
          </span>
          {test.timeTakenMinutes !== null && (
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" /> {test.timeTakenMinutes}m
            </span>
          )}
        </div>
        {test.remarks && <p className="mt-1.5 text-xs text-text-faint">{test.remarks}</p>}
      </div>

      <div className="flex shrink-0 gap-1">
        <button
          onClick={() => onEdit(test)}
          className="rounded-lg p-2 text-text-faint hover:bg-glass-fill hover:text-text-primary"
          aria-label="Edit test"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={handleDuplicate}
          className="rounded-lg p-2 text-text-faint hover:bg-glass-fill hover:text-text-primary"
          aria-label="Duplicate as retake"
        >
          <Copy className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={handleDelete}
          className="rounded-lg p-2 text-text-faint hover:bg-danger/10 hover:text-danger"
          aria-label="Delete test"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
