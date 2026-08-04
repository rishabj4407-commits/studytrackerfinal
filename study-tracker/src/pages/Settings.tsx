import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { Quote as QuoteIcon, History } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Input, Label } from "@/components/ui/Input";
import { SubjectManagerPanel } from "@/components/tasks/SubjectManagerPanel";
import { ActionHistoryPanel } from "@/components/history/ActionHistoryPanel";
import { db, updateSettings } from "@/lib/db";
import { recordCommand } from "@/lib/history";
import { QUOTES } from "@/lib/quotes";

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-lamp" : "bg-white/10"}`}
      aria-label={label}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${checked ? "translate-x-5" : "translate-x-0.5"}`}
      />
    </button>
  );
}

export default function Settings() {
  const settings = useLiveQuery(() => db.settings.get("app-settings"), []);

  const [dashboardTitle, setDashboardTitle] = useState("");
  const [dailyTarget, setDailyTarget] = useState(5);
  const [defaultDuration, setDefaultDuration] = useState(45);

  useEffect(() => {
    if (!settings) return;
    setDashboardTitle(settings.dashboardTitle);
    setDailyTarget(settings.dailyTargetTasks);
    setDefaultDuration(settings.defaultStudyDurationMinutes);
  }, [settings]);

  async function commitGeneral() {
    if (!settings) return;
    const previous = {
      dashboardTitle: settings.dashboardTitle,
      dailyTargetTasks: settings.dailyTargetTasks,
      defaultStudyDurationMinutes: settings.defaultStudyDurationMinutes,
    };
    const next = {
      dashboardTitle: dashboardTitle.trim() || "PrepPilot",
      dailyTargetTasks: dailyTarget,
      defaultStudyDurationMinutes: defaultDuration,
    };
    if (JSON.stringify(previous) === JSON.stringify(next)) return; // nothing changed, don't spam history

    await updateSettings(next);
    await recordCommand({
      entityType: "settings",
      label: "Updated general settings",
      undo: { op: "settings.patch", args: previous },
      redo: { op: "settings.patch", args: next },
    });
    toast.success("Settings saved");
  }

  async function toggleQuotes(value: boolean) {
    const previous = { motivationQuotesEnabled: settings?.motivationQuotesEnabled ?? true };
    const next = { motivationQuotesEnabled: value };
    await updateSettings(next);
    await recordCommand({
      entityType: "settings",
      label: value ? "Turned on motivation quotes" : "Turned off motivation quotes",
      undo: { op: "settings.patch", args: previous },
      redo: { op: "settings.patch", args: next },
    });
  }

  return (
    <div>
      <PageHeader title="Settings" description="Configure PrepPilot to fit your workflow." />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>General</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label htmlFor="dashboardTitle">Dashboard title</Label>
              <Input
                id="dashboardTitle"
                value={dashboardTitle}
                onChange={(e) => setDashboardTitle(e.target.value)}
                onBlur={commitGeneral}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="dailyTarget">Daily task target</Label>
                <Input
                  id="dailyTarget"
                  type="number"
                  min={1}
                  value={dailyTarget}
                  onChange={(e) => setDailyTarget(Number(e.target.value))}
                  onBlur={commitGeneral}
                />
              </div>
              <div>
                <Label htmlFor="defaultDuration">Default duration (min)</Label>
                <Input
                  id="defaultDuration"
                  type="number"
                  min={5}
                  value={defaultDuration}
                  onChange={(e) => setDefaultDuration(Number(e.target.value))}
                  onBlur={commitGeneral}
                />
              </div>
            </div>
            <p className="text-xs text-text-faint">Saves automatically when you tap away from a field.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Subjects</CardTitle>
          </CardHeader>
          <CardContent>
            <SubjectManagerPanel />
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Motivation</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between rounded-xl border border-glass-border bg-ink-900/30 p-3">
              <div className="flex items-center gap-2.5">
                <QuoteIcon className="h-4 w-4 text-lamp" strokeWidth={1.75} />
                <div>
                  <p className="text-sm text-text-primary">Show daily motivation quote</p>
                  <p className="text-xs text-text-muted">
                    {QUOTES.length} built-in quotes, fully offline — one new quote a day, no repeats until the full set has cycled through
                  </p>
                </div>
              </div>
              <Toggle
                checked={settings?.motivationQuotesEnabled ?? true}
                onChange={toggleQuotes}
                label="Toggle motivation quotes"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Action History</CardTitle>
            <History className="h-4 w-4 text-text-faint" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <ActionHistoryPanel />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
