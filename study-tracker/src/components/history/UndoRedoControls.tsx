import { Undo2, Redo2 } from "lucide-react";
import { toast } from "sonner";
import { undo, redo } from "@/lib/history";
import { useHistoryStatus } from "@/hooks/useHistoryStatus";
import { cn } from "@/lib/utils";

export function UndoRedoControls({ className }: { className?: string }) {
  const { canUndo, canRedo } = useHistoryStatus();

  async function handleUndo() {
    const label = await undo();
    if (label) toast.message(`Undid: ${label}`);
  }

  async function handleRedo() {
    const label = await redo();
    if (label) toast.message(`Redid: ${label}`);
  }

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <button
        onClick={handleUndo}
        disabled={!canUndo}
        aria-label="Undo"
        title="Undo"
        className="flex h-8 w-8 items-center justify-center rounded-lg text-text-faint transition-colors hover:bg-glass-fill hover:text-text-primary disabled:pointer-events-none disabled:opacity-30"
      >
        <Undo2 className="h-4 w-4" strokeWidth={1.75} />
      </button>
      <button
        onClick={handleRedo}
        disabled={!canRedo}
        aria-label="Redo"
        title="Redo"
        className="flex h-8 w-8 items-center justify-center rounded-lg text-text-faint transition-colors hover:bg-glass-fill hover:text-text-primary disabled:pointer-events-none disabled:opacity-30"
      >
        <Redo2 className="h-4 w-4" strokeWidth={1.75} />
      </button>
    </div>
  );
}
