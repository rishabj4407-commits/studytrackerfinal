import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ChevronLeft, ChevronRight, Wand2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StudyTimer } from "@/components/calendar/StudyTimer";
import { SmartPlannerDialog } from "@/components/calendar/SmartPlannerDialog";
import { DayDetailPanel } from "@/components/calendar/DayDetailPanel";
import { db } from "@/lib/db";
import { getMonthGrid, groupTasksByDate, groupTestsByDate } from "@/lib/calendar";
import { isTaskBacklog, todayIso } from "@/lib/backlog";
import { cn } from "@/lib/utils";

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function CalendarPage() {
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const tests = useLiveQuery(() => db.tests.toArray(), []) ?? [];

  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayIso());
  const [plannerOpen, setPlannerOpen] = useState(false);

  const grid = useMemo(() => getMonthGrid(year, month), [year, month]);
  const tasksByDate = useMemo(() => groupTasksByDate(tasks), [tasks]);
  const testsByDate = useMemo(() => groupTestsByDate(tests), [tests]);

  const monthLabel = new Date(year, month, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });

  function goToMonth(delta: number) {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  }

  function goToToday() {
    setYear(today.getFullYear());
    setMonth(today.getMonth());
    setSelectedDate(todayIso());
  }

  return (
    <div>
      <PageHeader
        title="Calendar"
        description="Tasks, tests, and backlogs by day."
        actions={
          <Button variant="secondary" size="sm" onClick={() => setPlannerOpen(true)}>
            <Wand2 className="h-4 w-4" /> Smart planner
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{monthLabel}</CardTitle>
            <div className="flex items-center gap-1">
              <button
                onClick={() => goToMonth(-1)}
                className="rounded-lg p-1.5 text-text-faint hover:bg-glass-fill hover:text-text-primary"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={goToToday}
                className="rounded-lg px-2 py-1 text-xs text-text-faint hover:bg-glass-fill hover:text-text-primary"
              >
                Today
              </button>
              <button
                onClick={() => goToMonth(1)}
                className="rounded-lg p-1.5 text-text-faint hover:bg-glass-fill hover:text-text-primary"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-medium uppercase tracking-wide text-text-faint">
              {WEEKDAY_LABELS.map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {grid.map((day) => {
                const dayTasks = tasksByDate.get(day.date) ?? [];
                const dayTests = testsByDate.get(day.date) ?? [];
                const hasBacklog = dayTasks.some(task => isTaskBacklog(task));
                const completedCount = dayTasks.filter((t) => t.status === "completed").length;
                const isSelected = day.date === selectedDate;

                return (
                  <button
                    key={day.date}
                    onClick={() => setSelectedDate(day.date)}
                    className={cn(
                      "flex aspect-square flex-col items-center justify-start gap-1 rounded-lg p-1 text-xs transition-colors sm:p-1.5",
                      !day.isCurrentMonth && "opacity-30",
                      isSelected ? "bg-lamp/15 ring-1 ring-lamp/50" : "hover:bg-glass-fill",
                      day.isToday && !isSelected && "bg-glass-fill"
                    )}
                  >
                    <span className={cn("font-mono", day.isToday ? "text-lamp-soft" : "text-text-primary")}>
                      {day.dayNumber}
                    </span>
                    <div className="flex flex-wrap items-center justify-center gap-0.5">
                      {hasBacklog && <span className="h-1.5 w-1.5 rounded-full bg-danger" title="Backlog" />}
                      {dayTasks.length > 0 && !hasBacklog && (
                        <span className="h-1.5 w-1.5 rounded-full bg-indigo" title="Tasks scheduled" />
                      )}
                      {completedCount > 0 && (
                        <span className="h-1.5 w-1.5 rounded-full bg-success" title="Completed" />
                      )}
                      {dayTests.length > 0 && <span className="h-1.5 w-1.5 rounded-full bg-lamp" title="Test" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Study timer</CardTitle>
            </CardHeader>
            <CardContent>
              <StudyTimer />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Selected day</CardTitle>
            </CardHeader>
            <CardContent>
              <DayDetailPanel
                date={selectedDate}
                tasks={tasksByDate.get(selectedDate) ?? []}
                tests={testsByDate.get(selectedDate) ?? []}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      <SmartPlannerDialog open={plannerOpen} onOpenChange={setPlannerOpen} />
    </div>
  );
}
