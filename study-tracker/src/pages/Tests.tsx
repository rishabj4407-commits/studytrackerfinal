import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { ClipboardCheck, Plus, TrendingUp, Award, Target as TargetIcon, Percent } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Select } from "@/components/ui/Input";
import { EmptyState } from "@/components/ui/EmptyState";
import { ChartTooltip } from "@/components/analytics/ChartTooltip";
import { TestRow } from "@/components/tests/TestRow";
import { TestFormDialog } from "@/components/tests/TestFormDialog";
import { db } from "@/lib/db";
import { getEffectiveTestStatus, getTestAnalytics, getImprovementTrend } from "@/lib/testStats";
import type { TestRecord, TestStatus } from "@/types";

const AXIS_STYLE = { fontSize: 11, fill: "#8B92A8" };

function StatBlock({ label, value, icon: Icon }: { label: string; value: string; icon: typeof Award }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-glass-border bg-ink-900/30 px-3 py-2.5">
      <Icon className="h-4 w-4 shrink-0 text-lamp" strokeWidth={1.75} />
      <div>
        <p className="font-mono text-lg font-semibold text-text-primary">{value}</p>
        <p className="text-xs text-text-muted">{label}</p>
      </div>
    </div>
  );
}

export default function Tests() {
  const tests = useLiveQuery(() => db.tests.orderBy("date").reverse().toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.orderBy("name").toArray(), []) ?? [];

  const [subjectFilter, setSubjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<TestStatus | "all">("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editingTest, setEditingTest] = useState<TestRecord | null>(null);

  const filtered = useMemo(() => {
    return tests.filter((t) => {
      if (subjectFilter !== "all" && t.subject !== subjectFilter) return false;
      if (statusFilter !== "all" && getEffectiveTestStatus(t) !== statusFilter) return false;
      return true;
    });
  }, [tests, subjectFilter, statusFilter]);

  const analytics = getTestAnalytics(tests);
  const trend = getImprovementTrend(tests);

  function openAdd() {
    setEditingTest(null);
    setFormOpen(true);
  }
  function openEdit(test: TestRecord) {
    setEditingTest(test);
    setFormOpen(true);
  }

  return (
    <div>
      <PageHeader
        title="Tests"
        description="Track mock tests and exam performance."
        actions={
          <Button size="sm" onClick={openAdd}>
            <Plus className="h-4 w-4" /> Add test
          </Button>
        }
      />

      {tests.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No tests logged yet"
          description="Add a test to start tracking marks, targets, and trends."
          action={<Button size="sm" onClick={openAdd}>Add test</Button>}
        />
      ) : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatBlock label="Average score" value={analytics.averagePercent !== null ? `${analytics.averagePercent}%` : "—"} icon={Percent} />
            <StatBlock label="Highest" value={analytics.highestPercent !== null ? `${analytics.highestPercent}%` : "—"} icon={Award} />
            <StatBlock label="Lowest" value={analytics.lowestPercent !== null ? `${analytics.lowestPercent}%` : "—"} icon={TargetIcon} />
            <StatBlock label="Met target" value={analytics.passPercent !== null ? `${analytics.passPercent}%` : "—"} icon={TrendingUp} />
          </div>

          {trend.length >= 2 && (
            <Card className="mb-5">
              <CardHeader>
                <CardTitle>Improvement trend</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trend} margin={{ left: -20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                      <XAxis dataKey="label" tick={AXIS_STYLE} axisLine={false} tickLine={false} />
                      <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} domain={[0, 100]} unit="%" />
                      <Tooltip content={<ChartTooltip />} cursor={{ stroke: "rgba(255,255,255,0.15)" }} />
                      <Line type="monotone" dataKey="percent" name="Score %" stroke="#F5A623" strokeWidth={2} dot={{ r: 3, fill: "#F5A623" }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="sm:w-44">
              <option value="all">All subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as TestStatus | "all")} className="sm:w-40">
              <option value="all">All tests</option>
              <option value="upcoming">Upcoming</option>
              <option value="completed">Completed</option>
              <option value="missed">Missed</option>
            </Select>
          </Card>

          {filtered.length === 0 ? (
            <EmptyState icon={ClipboardCheck} title="No matching tests" description="Try a different filter." />
          ) : (
            <div className="space-y-2">
              {filtered.map((test) => (
                <TestRow key={test.id} test={test} onEdit={openEdit} />
              ))}
            </div>
          )}
        </>
      )}

      <TestFormDialog open={formOpen} onOpenChange={setFormOpen} editingTest={editingTest} />
    </div>
  );
}
