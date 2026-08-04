import { useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  ChevronDown,
  FileSpreadsheet,
  UploadCloud,
} from "lucide-react";

import { Dialog, DialogContent } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import {
  parseExcelFile,
  type ExcelImportResult,
  type ImportIssue,
} from "@/lib/excelImport";
import { bulkAddTasks } from "@/lib/tasks";

interface ImportExcelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const REASON_LABEL: Record<ImportIssue["reason"], string> = {
  "empty-row": "Empty row",
  "invalid-subject": "Missing subject",
  "invalid-date": "Invalid date",
  "duplicate-lecture-code": "Duplicate lecture code",
};

function groupIssues(issues: ImportIssue[]) {
  const byReason = new Map<ImportIssue["reason"], ImportIssue[]>();

  for (const issue of issues) {
    if (!byReason.has(issue.reason)) {
      byReason.set(issue.reason, []);
    }

    byReason.get(issue.reason)!.push(issue);
  }

  return byReason;
}

export function ImportExcelDialog({
  open,
  onOpenChange,
}: ImportExcelDialogProps) {
  const [result, setResult] = useState<ExcelImportResult | null>(null);
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  async function handleFile(file: File) {
    setBusy(true);
    setFileName(file.name);
    setDetailsOpen(false);

    try {
      const parsed = await parseExcelFile(file);

      setResult(parsed);

      if (parsed.rows.length === 0) {
        toast.error(
          "No usable rows found — check column headers match Subject, Chapter, Lecture / Task, Date, Status, Duration, Notes."
        );
      }
    } catch {
      toast.error("Couldn't read that file. Make sure it's a valid .xlsx file.");
      setResult(null);
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirm() {
    if (!result || result.rows.length === 0) return;

    setBusy(true);

    try {
      const count = await bulkAddTasks(result.rows);

      toast.success(`Imported ${count} task${count === 1 ? "" : "s"}`);

      reset();
      onOpenChange(false);
    } catch {
      toast.error("Import failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setResult(null);
    setFileName("");
    setDetailsOpen(false);
  }

  const issueGroups: Map<ImportIssue["reason"], ImportIssue[]> = result
    ? groupIssues(result.issues)
    : new Map<ImportIssue["reason"], ImportIssue[]>();

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) reset();
        onOpenChange(v);
      }}
    >
      <DialogContent
        title="Import from Excel"
        description="Columns expected: Subject, Chapter, Lecture / Task (or Lecture Code), Date, Status, Duration, Notes."
      >
        {!result ? (
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-glass-border py-12 text-center transition-colors hover:bg-glass-fill">
            <UploadCloud
              className="h-6 w-6 text-text-faint"
              strokeWidth={1.5}
            />

            <span className="text-sm text-text-primary">
              Tap to choose a .xlsx file
            </span>

            <span className="text-xs text-text-faint">
              Works fully offline
            </span>

            <input
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];

                if (file) {
                  handleFile(file);
                }
              }}
            />
          </label>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-glass-border bg-ink-900/40 p-3">
              <FileSpreadsheet
                className="h-5 w-5 shrink-0 text-lamp"
                strokeWidth={1.75}
              />

              <div className="min-w-0">
                <p className="truncate text-sm text-text-primary">
                  {fileName}
                </p>

                <p className="text-xs text-text-muted">
                  {result.rows.length} of {result.totalRows} rows ready to
                  import
                </p>
              </div>
            </div>

            {result.issues.length > 0 && (
              <div className="rounded-xl border border-danger/30 bg-danger/5 p-3">
                <button
                  onClick={() => setDetailsOpen((v) => !v)}
                  className="flex w-full items-center justify-between gap-2 text-left"
                >
                  <span className="flex items-center gap-2 text-sm text-danger">
                    <AlertCircle className="h-4 w-4 shrink-0" />

                    {result.issues.length} row
                    {result.issues.length === 1 ? "" : "s"} skipped — won't be
                    imported
                  </span>

                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-danger transition-transform ${
                      detailsOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {detailsOpen && (
                  <div className="mt-3 space-y-3 border-t border-danger/20 pt-3">
                    {Array.from(issueGroups.entries()).map(
                      ([reason, group]: [
                        ImportIssue["reason"],
                        ImportIssue[]
                      ]) => (
                        <div key={reason}>
                          <p className="mb-1 text-xs font-medium text-text-primary">
                            {REASON_LABEL[reason]} ({group.length})
                          </p>

                          <ul className="space-y-0.5 text-xs text-text-muted">
                            {group
                              .slice(0, 8)
                              .map((issue: ImportIssue, i: number) => (
                                <li key={i}>
                                  Row {issue.row}: {issue.detail}
                                </li>
                              ))}

                            {group.length > 8 && (
                              <li>…and {group.length - 8} more</li>
                            )}
                          </ul>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={reset}
                disabled={busy}
              >
                Choose a different file
              </Button>

              <Button
                type="button"
                onClick={handleConfirm}
                disabled={busy || result.rows.length === 0}
              >
                Import {result.rows.length} task
                {result.rows.length === 1 ? "" : "s"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
