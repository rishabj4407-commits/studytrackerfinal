import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router-dom";
import { ListTodo, Quote, AlertTriangle, Check, Clock, Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { db } from "@/lib/db";
import { isTaskToday, isTaskBacklog, formatDisplayDate } from "@/lib/backlog";
import { getOverallProgress } from "@/lib/dashboardStats";
import { getDailyQuote } from "@/lib/quotes";
import { toggleTaskComplete } from "@/lib/tasks";
import { cn } from "@/lib/utils";
import type { Task } from "@/types";

function ProgressRing({ percent }: { percent: number }) {
  const r = 70;
  const circumference = 2 * Math.PI * r;
  return (
    <div className="lamp-halo relative flex h-32 w-32 items-center justify-center rounded-full sm:h-40 sm:w-40">
      <svg className="h-32 w-32 -rotate-90 sm:h-40 sm:w-40" viewBox="0 0 160 160">
        <circle cx="80" cy="80" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
        <circle
          cx="80"
          cy="80"
          r={r}
          fill="none"
          stroke="#F5A623"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent / 100)}
          style={{ transition: "stroke-dashoffset 0.6s ease-out" }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="font-mono text-3xl font-semibold text-text-primary">{percent}%</span>
        <span className="text-xs text-text-muted">Overall progress</span>
      </div>
    </div>
  );
}

// Compact row for the Dashboard's Today's Tasks / Backlog lists —
// intentionally simpler than the full Tasks-page TaskRow (no edit/
// duplicate/delete here, just what the dashboard needs: subject,
// lecture code, duration, status, and a complete toggle).
function DashboardTaskRow({ task, showDate }: { task: Task; showDate?: boolean }) {
  const isDone = task.status === "completed";
  return (
    <div className="flex items-center gap-3 rounded-xl border border-glass-border bg-ink-900/30 px-3 py-2.5">
      <button
        onClick={() => toggleTaskComplete(task.id)}
        aria-label={isDone ? "Mark as pending" : "Mark as completed"}
        className={cn(
          "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
          isDone
            ? "border-success bg-success/20 text-success"
            : "border-glass-border text-transparent hover:border-lamp"
        )}
      >
        <Check className="h-3.5 w-3.5" />
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="indigo">{task.subject}</Badge>
          <span className={cn("truncate text-sm text-text-primary", isDone && "line-through opacity-60")}>
            {task.lectureOrTask}
          </span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-text-muted">
          {showDate && <span>Scheduled {formatDisplayDate(task.date)}</span>}
          {task.durationMinutes > 0 && (
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" /> {task.durationMinutes}m
            </span>
          )}
        </div>
      </div>

      <Badge variant={isDone ? "success" : showDate ? "danger" : "lamp"}>
        {isDone ? "Completed" : showDate ? "Backlog" : "Pending"}
      </Badge>
    </div>
  );
}

export default function Dashboard() {
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const settings = useLiveQuery(() => db.settings.get("app-settings"), []);
  const [quote, setQuote] = useState<string | null>(null);

  useEffect(() => {
    getDailyQuote().then(setQuote);
  }, []);

  const hasTasks = tasks.length > 0;
  const progress = getOverallProgress(tasks);
  const quotesEnabled = settings?.motivationQuotesEnabled ?? true;

  // Today's Tasks: only tasks whose effective day (6 AM-aware) is
  // today — never future-dated tasks. Pending sorts before completed.
  const todaysTasks = tasks
    .filter((t) => isTaskToday(t))
    .sort((a, b) => (a.status === b.status ? 0 : a.status === "completed" ? 1 : -1));

  // Backlog: kept in its own section, never merged with Today's Tasks.
  const backlogTasks = tasks.filter((t) => isTaskBacklog(t)).sort((a, b) => a.date.localeCompare(b.date));

  if (!hasTasks) {
    return (
      <div>
        <PageHeader title="Dashboard" description="Your progress at a glance." />
        <EmptyState
          icon={ListTodo}
          title="No tasks yet"
          description="Add your first task or import an Excel sheet to see your progress here."
          action={
            <Button size="sm" asChild>
              <Link to="/tasks">
                <Plus className="h-4 w-4" /> Go to Tasks
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Dashboard" description="Your progress at a glance." />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="flex flex-col items-center justify-center py-8 sm:py-10">
          <ProgressRing percent={progress.percent} />
          <p className="mt-4 text-xs text-text-faint">
            {progress.completed} of {progress.total} tasks completed
          </p>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Daily motivation</CardTitle>
          </CardHeader>
          <CardContent>
            {quotesEnabled ? (
              <div className="flex items-start gap-2">
                <Quote className="mt-1 h-4 w-4 shrink-0 text-lamp" strokeWidth={1.75} />
                <p className="font-display text-sm italic text-text-primary">
                  {quote ?? "Loading today's quote…"}
                </p>
              </div>
            ) : (
              <p className="text-sm text-text-muted">Quotes are turned off in Settings.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-5">
        <Card>
          <CardHeader>
            <CardTitle>Today's tasks</CardTitle>
            <Link to="/tasks" className="text-xs text-text-faint hover:text-lamp-soft">
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {todaysTasks.length === 0 ? (
              <p className="py-6 text-center text-sm text-text-muted">Nothing scheduled for today.</p>
            ) : (
              todaysTasks.map((task) => <DashboardTaskRow key={task.id} task={task} />)
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-5">
        <Card>
          <CardHeader>
            <CardTitle>Backlog</CardTitle>
            {backlogTasks.length > 0 && (
              <span className="flex items-center gap-1 text-xs text-danger">
                <AlertTriangle className="h-3 w-3" /> {backlogTasks.length} overdue
              </span>
            )}
          </CardHeader>
          <CardContent className="space-y-2">
            {backlogTasks.length === 0 ? (
              <p className="py-6 text-center text-sm text-text-muted">No backlog — you're caught up.</p>
            ) : (
              backlogTasks.map((task) => <DashboardTaskRow key={task.id} task={task} showDate />)
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
