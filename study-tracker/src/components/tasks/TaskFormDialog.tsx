import { useEffect, useState, type FormEvent } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { Dialog, DialogContent } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Label, Select } from "@/components/ui/Input";
import { db } from "@/lib/db";
import { addTask, updateTask, type TaskInput } from "@/lib/tasks";
import { todayIso } from "@/lib/backlog";
import type { Task } from "@/types";

const EMPTY: TaskInput = {
  subject: "",
  chapter: "",
  lectureOrTask: "",
  date: todayIso(),
  durationMinutes: 30,
  notes: "",
};

interface TaskFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingTask?: Task | null;
  defaultSubject?: string;
}

export function TaskFormDialog({ open, onOpenChange, editingTask, defaultSubject }: TaskFormDialogProps) {
  const subjects = useLiveQuery(() => db.subjects.orderBy("name").toArray(), []) ?? [];
  const [form, setForm] = useState<TaskInput>(EMPTY);
  const [newSubjectMode, setNewSubjectMode] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingTask) {
      setForm({
        subject: editingTask.subject,
        chapter: editingTask.chapter,
        lectureOrTask: editingTask.lectureOrTask,
        date: editingTask.date,
        durationMinutes: editingTask.durationMinutes,
        notes: editingTask.notes,
        status: editingTask.status,
      });
      setNewSubjectMode(false);
    } else {
      setForm({ ...EMPTY, subject: defaultSubject ?? subjects[0]?.name ?? "" });
      setNewSubjectMode(subjects.length === 0);
    }
  }, [open, editingTask, defaultSubject, subjects.length]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.subject.trim() || !form.lectureOrTask.trim()) {
      toast.error("Subject and task name are required.");
      return;
    }
    setSaving(true);
    try {
      if (editingTask) {
        await updateTask(editingTask.id, form);
        toast.success("Task updated");
      } else {
        await addTask(form);
        toast.success("Task added");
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
      <DialogContent title={editingTask ? "Edit task" : "Add task"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="subject">Subject</Label>
            {newSubjectMode || subjects.length === 0 ? (
              <Input
                id="subject"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="e.g. Physics"
                autoFocus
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="chapter">Chapter</Label>
              <Input
                id="chapter"
                value={form.chapter}
                onChange={(e) => setForm({ ...form, chapter: e.target.value })}
                placeholder="e.g. Kinematics"
              />
            </div>
            <div>
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="lectureOrTask">Lecture / Task</Label>
            <Input
              id="lectureOrTask"
              value={form.lectureOrTask}
              onChange={(e) => setForm({ ...form, lectureOrTask: e.target.value })}
              placeholder="e.g. Lecture 4 — Projectile motion"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="duration">Duration (minutes)</Label>
              <Input
                id="duration"
                type="number"
                min={0}
                value={form.durationMinutes}
                onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label htmlFor="status">Status</Label>
              <Select
                id="status"
                value={form.status ?? "pending"}
                onChange={(e) => setForm({ ...form, status: e.target.value as TaskInput["status"] })}
              >
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Optional"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {editingTask ? "Save changes" : "Add task"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
