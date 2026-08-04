import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Wand2 } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Input";
import { previewRedistribution, redistributeBacklog, type RedistributionPreview } from "@/lib/planner";

interface SmartPlannerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SmartPlannerDialog({ open, onOpenChange }: SmartPlannerDialogProps) {
  const [windowDays, setWindowDays] = useState(7);
  const [preview, setPreview] = useState<RedistributionPreview | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    previewRedistribution(windowDays).then(setPreview);
  }, [open, windowDays]);

  async function handleRedistribute() {
    setBusy(true);
    try {
      const count = await redistributeBacklog(windowDays);
      if (count === 0) {
        toast.message("No backlog to redistribute — you're caught up.");
      } else {
        toast.success(`Spread ${count} backlog task${count === 1 ? "" : "s"} across the next ${windowDays} days`);
      }
      onOpenChange(false);
    } catch {
      toast.error("Couldn't redistribute tasks. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const maxLoad = preview ? Math.max(1, ...preview.loadBefore.map((d) => d.count)) : 1;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Smart planner"
        description="Spreads overdue (backlog) tasks evenly across upcoming days so no single day gets overloaded."
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-text-muted">Redistribute across</span>
            <Select value={windowDays} onChange={(e) => setWindowDays(Number(e.target.value))} className="w-32">
              <option value={7}>7 days</option>
              <option value={14}>14 days</option>
              <option value={21}>21 days</option>
            </Select>
          </div>

          {preview && (
            <>
              <div className="rounded-xl border border-glass-border bg-ink-900/30 p-3">
                <p className="text-sm text-text-primary">
                  <span className="font-mono font-semibold text-lamp">{preview.backlogCount}</span> backlog task
                  {preview.backlogCount === 1 ? "" : "s"} will be spread across the next {windowDays} days.
                </p>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-text-muted">Current load (before redistribution)</p>
                <div className="flex items-end gap-1">
                  {preview.loadBefore.map((d) => (
                    <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
                      <div
                        className="w-full rounded-t bg-indigo/40"
                        style={{ height: `${Math.max(4, (d.count / maxLoad) * 48)}px` }}
                        title={`${d.date}: ${d.count} task${d.count === 1 ? "" : "s"}`}
                      />
                      <span className="text-[9px] text-text-faint">{d.date.slice(8)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleRedistribute}
              disabled={busy || !preview || preview.backlogCount === 0}
            >
              <Wand2 className="h-4 w-4" /> Redistribute
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
