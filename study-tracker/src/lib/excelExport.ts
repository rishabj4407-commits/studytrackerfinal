import * as XLSX from "xlsx";
import type { Task } from "@/types";

export function exportTasksToExcel(tasks: Task[], filename = "preppilot-tasks.xlsx"): void {
  const rows = tasks.map((t) => ({
    Subject: t.subject,
    Chapter: t.chapter,
    "Lecture / Task": t.lectureOrTask,
    Date: t.date,
    Status: t.status === "completed" ? "Completed" : "Pending",
    Duration: t.durationMinutes,
    Notes: t.notes,
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Tasks");
  XLSX.writeFile(workbook, filename);
}
