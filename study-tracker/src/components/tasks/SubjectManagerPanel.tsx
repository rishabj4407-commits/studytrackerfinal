import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { db } from "@/lib/db";
import { addSubject, deleteSubject, renameSubjectGlobally } from "@/lib/subjects";

// Core subject-management UI, usable standalone (Settings page) or
// wrapped in a Dialog (SubjectManagerDialog, used from the Tasks page).
export function SubjectManagerPanel() {
  const subjects = useLiveQuery(() => db.subjects.orderBy("name").toArray(), []) ?? [];
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [newName, setNewName] = useState("");

  async function handleAdd() {
    if (!newName.trim()) return;
    try {
      await addSubject(newName);
      setNewName("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add subject");
    }
  }

  async function handleRename(id: string) {
    try {
      await renameSubjectGlobally(id, editValue);
      toast.success("Subject renamed everywhere it's used");
      setEditingId(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Rename failed");
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete "${name}"? Tasks already using this subject will keep the label.`)) return;
    await deleteSubject(id);
    toast.success("Subject deleted");
  }

  return (
    <div>
      <div className="mb-4 flex gap-2">
        <Input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New subject name"
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAdd())}
        />
        <Button type="button" size="icon" onClick={handleAdd} aria-label="Add subject">
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      <div className="space-y-1.5">
        {subjects.length === 0 && (
          <p className="py-6 text-center text-sm text-text-muted">No subjects yet — add one above.</p>
        )}
        {subjects.map((s) => (
          <div
            key={s.id}
            className="flex items-center gap-2 rounded-xl border border-glass-border bg-ink-900/30 px-3 py-2"
          >
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} aria-hidden />
            {editingId === s.id ? (
              <>
                <Input
                  autoFocus
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  className="h-8 flex-1"
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleRename(s.id))}
                />
                <button onClick={() => handleRename(s.id)} className="rounded-lg p-1.5 text-success hover:bg-glass-fill" aria-label="Save">
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => setEditingId(null)} className="rounded-lg p-1.5 text-text-faint hover:bg-glass-fill" aria-label="Cancel">
                  <X className="h-3.5 w-3.5" />
                </button>
              </>
            ) : (
              <>
                <span className="flex-1 truncate text-sm text-text-primary">{s.name}</span>
                <button
                  onClick={() => {
                    setEditingId(s.id);
                    setEditValue(s.name);
                  }}
                  className="rounded-lg p-1.5 text-text-faint hover:bg-glass-fill hover:text-text-primary"
                  aria-label={`Rename ${s.name}`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(s.id, s.name)}
                  className="rounded-lg p-1.5 text-text-faint hover:bg-danger/10 hover:text-danger"
                  aria-label={`Delete ${s.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
