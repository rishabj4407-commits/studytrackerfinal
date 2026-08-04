import { useEffect, useState, type FormEvent } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { Dialog, DialogContent } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Label, Select } from "@/components/ui/Input";
import { db } from "@/lib/db";
import { addTest, updateTest, type TestInput } from "@/lib/tests";
import { todayIso } from "@/lib/backlog";
import type { TestRecord } from "@/types";

const EMPTY: TestInput = {
  name: "",
  subject: "",
  date: todayIso(),
  maxMarks: 100,
  targetMarks: 60,
  obtainedMarks: null,
  timeTakenMinutes: null,
  remarks: "",
};

interface TestFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingTest?: TestRecord | null;
}

export function TestFormDialog({ open, onOpenChange, editingTest }: TestFormDialogProps) {
  const subjects = useLiveQuery(() => db.subjects.orderBy("name").toArray(), []) ?? [];
  const [form, setForm] = useState<TestInput>(EMPTY);
  const [newSubjectMode, setNewSubjectMode] = useState(false);
  const [recordResult, setRecordResult] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingTest) {
      setForm({
        name: editingTest.name,
        subject: editingTest.subject,
        date: editingTest.date,
        maxMarks: editingTest.maxMarks,
        targetMarks: editingTest.targetMarks,
        obtainedMarks: editingTest.obtainedMarks,
        timeTakenMinutes: editingTest.timeTakenMinutes,
        remarks: editingTest.remarks,
      });
      setRecordResult(editingTest.obtainedMarks !== null);
      setNewSubjectMode(false);
    } else {
      setForm({ ...EMPTY, subject: subjects[0]?.name ?? "" });
      setRecordResult(false);
      setNewSubjectMode(subjects.length === 0);
    }
  }, [open, editingTest, subjects.length]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.subject.trim()) {
      toast.error("Test name and subject are required.");
      return;
    }
    setSaving(true);
    try {
      const payload: TestInput = {
        ...form,
        obtainedMarks: recordResult ? form.obtainedMarks : null,
        timeTakenMinutes: recordResult ? form.timeTakenMinutes : null,
      };
      if (editingTest) {
        await updateTest(editingTest.id, payload);
        toast.success("Test updated");
      } else {
        await addTest(payload);
        toast.success("Test added");
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={editingTest ? "Edit test" : "Add test"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Test name</Label>
            <Input
              id="name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Mock Test 3"
              autoFocus
            />
          </div>

          <div>
            <Label htmlFor="subject">Subject</Label>
            {newSubjectMode || subjects.length === 0 ? (
              <Input
                id="subject"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="e.g. Cost Accounting"
              />
            ) : (
              <div className="flex gap-2">
                <Select
                  id="subject"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="flex-1"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </Select>
                <Button type="button" variant="outline" size="sm" onClick={() => setNewSubjectMode(true)}>
                  New
                </Button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="maxMarks">Max marks</Label>
              <Input
                id="maxMarks"
                type="number"
                min={1}
                value={form.maxMarks}
                onChange={(e) => setForm({ ...form, maxMarks: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label htmlFor="targetMarks">Target</Label>
              <Input
                id="targetMarks"
                type="number"
                min={0}
                value={form.targetMarks}
                onChange={(e) => setForm({ ...form, targetMarks: Number(e.target.value) })}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-text-primary">
            <input
              type="checkbox"
              checked={recordResult}
              onChange={(e) => setRecordResult(e.target.checked)}
              className="h-4 w-4 rounded border-glass-border accent-amber-500"
            />
            Record a result (test already taken)
          </label>

          {recordResult && (
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-glass-border bg-ink-900/30 p-3">
              <div>
                <Label htmlFor="obtainedMarks">Marks obtained</Label>
                <Input
                  id="obtainedMarks"
                  type="number"
                  min={0}
                  value={form.obtainedMarks ?? ""}
                  onChange={(e) => setForm({ ...form, obtainedMarks: e.target.value === "" ? null : Number(e.target.value) })}
                />
              </div>
              <div>
                <Label htmlFor="timeTaken">Time taken (min)</Label>
                <Input
                  id="timeTaken"
                  type="number"
                  min={0}
                  value={form.timeTakenMinutes ?? ""}
                  onChange={(e) => setForm({ ...form, timeTakenMinutes: e.target.value === "" ? null : Number(e.target.value) })}
                />
              </div>
            </div>
          )}

          <div>
            <Label htmlFor="remarks">Remarks</Label>
            <Textarea
              id="remarks"
              rows={2}
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              placeholder="Optional — what went well, what to revisit"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {editingTest ? "Save changes" : "Add test"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
