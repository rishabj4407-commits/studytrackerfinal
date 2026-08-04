import { addDays, format, parseISO } from "date-fns";
import { db } from "@/lib/db";
import { nowIso } from "@/lib/utils";
import { recordCommand } from "@/lib/history";
import { isTaskBacklog, todayIso } from "@/lib/backlog";
import type { Task } from "@/types";

export interface RedistributionPreview {
  backlogCount: number;
  windowDays: number;
  loadBefore: { date: string; count: number }[];
}

export async function previewRedistribution(windowDays: number): Promise<RedistributionPreview> {
  const allTasks = await db.tasks.toArray();

  const backlogCount = allTasks.filter((task) => isTaskBacklog(task)).length;

  const today = parseISO(todayIso());

  const loadBefore = Array.from({ length: windowDays }).map((_, i) => {
    const date = format(addDays(today, i), "yyyy-MM-dd");
    const count = allTasks.filter(
      (t) => t.status !== "completed" && t.date === date
    ).length;

    return { date, count };
  });

  return {
    backlogCount,
    windowDays,
    loadBefore,
  };
}

// Greedy load-balancing: repeatedly assign the next backlog task to
// whichever day in the window currently has the fewest pending tasks,
// so work spreads out instead of dumping everything on day one.
export async function redistributeBacklog(
  windowDays: number
): Promise<number> {
  const allTasks = await db.tasks.toArray();

  const backlog = allTasks
    .filter((task) => isTaskBacklog(task))
    .sort((a, b) => a.date.localeCompare(b.date));

  if (backlog.length === 0) return 0;

  const today = parseISO(todayIso());

  const windowDates = Array.from({ length: windowDays }).map((_, i) =>
    format(addDays(today, i), "yyyy-MM-dd")
  );

  const loadByDate = new Map<string, number>();

  for (const date of windowDates) {
    loadByDate.set(
      date,
      allTasks.filter(
        (t) =>
          t.status !== "completed" &&
          t.date === date &&
          !isTaskBacklog(t)
      ).length
    );
  }

  const updates: { id: string; date: string; previousDate: string }[] = [];
  const taskById = new Map(backlog.map((t) => [t.id, t]));

  for (const task of backlog) {
    let lightestDate = windowDates[0];
    let lightestLoad = Infinity;

    for (const date of windowDates) {
      const load = loadByDate.get(date) ?? 0;

      if (load < lightestLoad) {
        lightestLoad = load;
        lightestDate = date;
      }
    }

    updates.push({
      id: task.id,
      date: lightestDate,
      previousDate: taskById.get(task.id)!.date,
    });

    loadByDate.set(lightestDate, lightestLoad + 1);
  }

  await db.transaction("rw", db.tasks, async () => {
    await Promise.all(
      updates.map(({ id, date }) =>
        db.tasks.update(id, {
          date,
          updatedAt: nowIso(),
        } as Partial<Task>)
      )
    );
  });

  await recordCommand({
    entityType: "planner",
    label: `Redistributed ${updates.length} backlog task${
      updates.length === 1 ? "" : "s"
    } across ${windowDays} days`,
    undo: {
      op: "tasks.patchMany",
      args: {
        changes: updates.map((u) => ({
          id: u.id,
          changes: { date: u.previousDate },
        })),
      },
    },
    redo: {
      op: "tasks.patchMany",
      args: {
        changes: updates.map((u) => ({
          id: u.id,
          changes: { date: u.date },
        })),
      },
    },
  });

  return updates.length;
}
