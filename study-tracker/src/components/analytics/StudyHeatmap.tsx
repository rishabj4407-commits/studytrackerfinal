import { format, parseISO } from "date-fns";
import type { HeatmapCell } from "@/lib/analyticsStats";

const LEVEL_COLOR: Record<HeatmapCell["level"], string> = {
  0: "rgba(255,255,255,0.05)",
  1: "rgba(245,166,35,0.25)",
  2: "rgba(245,166,35,0.5)",
  3: "rgba(245,166,35,0.75)",
  4: "#F5A623",
};

// Renders `cells` (flat, oldest→newest) as a week-column grid, like a
// GitHub contribution graph, colored by study-minutes intensity.
export function StudyHeatmap({ cells }: { cells: HeatmapCell[] }) {
  const weeks: HeatmapCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }

  return (
    <div className="scrollbar-thin overflow-x-auto pb-2">
      <div className="flex gap-1">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-1">
            {week.map((cell) => (
              <div
                key={cell.date}
                title={`${format(parseISO(cell.date), "MMM d, yyyy")} — ${cell.minutes}m studied`}
                className="h-3 w-3 rounded-sm"
                style={{ backgroundColor: LEVEL_COLOR[cell.level] }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-1.5 text-xs text-text-faint">
        <span>Less</span>
        {([0, 1, 2, 3, 4] as const).map((l) => (
          <div key={l} className="h-3 w-3 rounded-sm" style={{ backgroundColor: LEVEL_COLOR[l] }} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
