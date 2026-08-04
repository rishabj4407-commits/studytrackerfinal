import { useLiveQuery } from "dexie-react-hooks";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { BarChart3, CalendarCheck2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ChartTooltip } from "@/components/analytics/ChartTooltip";
import { StudyHeatmap } from "@/components/analytics/StudyHeatmap";
import { db } from "@/lib/db";
import {
  getSubjectProgress,
  getSubjectDistribution,
  getDailyProductivity,
  getWeeklyProductivity,
  getMonthlyProductivity,
  getStudyHoursHeatmap,
  getCompletionEstimate,
} from "@/lib/analyticsStats";

const AXIS_STYLE = { fontSize: 11, fill: "#8B92A8" };

export default function Analytics() {
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];

  if (tasks.length === 0) {
    return (
      <div>
        <PageHeader title="Analytics" description="Trends across subjects and time." />
        <EmptyState
          icon={BarChart3}
          title="Nothing to chart yet"
          description="Add or import tasks, then complete a few — charts fill in automatically."
        />
      </div>
    );
  }

  const subjectProgress = getSubjectProgress(tasks, subjects);
  const subjectDistribution = getSubjectDistribution(tasks, subjects);
  const daily = getDailyProductivity(tasks, 14);
  const weekly = getWeeklyProductivity(tasks, 8);
  const monthly = getMonthlyProductivity(tasks, 6);
  const heatmap = getStudyHoursHeatmap(tasks, 12);
  const estimate = getCompletionEstimate(tasks);

  return (
    <div>
      <PageHeader title="Analytics" description="Trends across subjects and time." />

      {/* Completion estimate insight banner */}
      <Card className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-lamp/10">
            <CalendarCheck2 className="h-5 w-5 text-lamp" strokeWidth={1.75} />
          </div>
          <div>
            <p className="text-sm text-text-primary">
              {estimate.etaDate
                ? `At your current pace, you'll clear the ${estimate.remaining} remaining tasks by ${estimate.etaDate}.`
                : estimate.remaining === 0
                ? "Everything's done — nothing left to estimate."
                : "Not enough recent activity yet to estimate a finish date."}
            </p>
            {estimate.pace > 0 && (
              <p className="mt-0.5 text-xs text-text-muted">~{estimate.pace} tasks/day recent pace</p>
            )}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Subject progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectProgress} layout="vertical" margin={{ left: 8, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                  <XAxis type="number" tick={AXIS_STYLE} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="subject"
                    tick={AXIS_STYLE}
                    axisLine={false}
                    tickLine={false}
                    width={90}
                  />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Bar dataKey="completed" stackId="a" fill="#34D399" name="Completed" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="remaining" stackId="a" fill="rgba(255,255,255,0.12)" name="Remaining" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Subject distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {subjectDistribution.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No completed tasks yet"
                description="Time-by-subject fills in once you complete a few tasks."
                className="border-none py-10"
              />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={subjectDistribution}
                      dataKey="minutes"
                      nameKey="subject"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={2}
                    >
                      {subjectDistribution.map((entry) => (
                        <Cell key={entry.subject} fill={entry.color} stroke="transparent" />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                    <Legend
                      verticalAlign="bottom"
                      height={36}
                      formatter={(value) => <span className="text-xs text-text-muted">{value}</span>}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Daily productivity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={daily} margin={{ left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="label" tick={AXIS_STYLE} axisLine={false} tickLine={false} interval={1} />
                  <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Bar dataKey="completed" fill="#F5A623" name="Completed" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Weekly productivity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weekly} margin={{ left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="label" tick={AXIS_STYLE} axisLine={false} tickLine={false} />
                  <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ stroke: "rgba(255,255,255,0.15)" }} />
                  <Line
                    type="monotone"
                    dataKey="completed"
                    name="Completed"
                    stroke="#6366F1"
                    strokeWidth={2}
                    dot={{ r: 3, fill: "#6366F1" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Monthly productivity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly} margin={{ left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="label" tick={AXIS_STYLE} axisLine={false} tickLine={false} />
                  <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Bar dataKey="completed" fill="#34D399" name="Completed" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Study hours heatmap</CardTitle>
          </CardHeader>
          <CardContent>
            <StudyHeatmap cells={heatmap} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
