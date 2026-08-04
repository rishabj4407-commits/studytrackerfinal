import type { TooltipProps } from "recharts";

export function ChartTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="glass rounded-xl px-3 py-2 text-xs">
      {label && <p className="mb-1 font-medium text-text-primary">{label}</p>}
      {payload.map((entry, i) => (
        <p key={i} style={{ color: entry.color }}>
          {entry.name}: <span className="font-mono text-text-primary">{entry.value}</span>
        </p>
      ))}
    </div>
  );
}
