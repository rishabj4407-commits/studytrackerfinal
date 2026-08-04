import { Dialog, DialogContent } from "@/components/ui/Dialog";
import { SubjectManagerPanel } from "./SubjectManagerPanel";

interface SubjectManagerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SubjectManagerDialog({ open, onOpenChange }: SubjectManagerDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Subjects" description="Renaming updates every task and test using this subject.">
        <SubjectManagerPanel />
      </DialogContent>
    </Dialog>
  );
}
