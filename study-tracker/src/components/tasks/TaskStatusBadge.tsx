import { Badge } from "@/components/ui/Badge";
import type { Task } from "@/types";
import { getEffectiveStatus } from "@/lib/backlog";

const CONFIG = {
  completed: { label: "Completed", variant: "success" as const },
  backlog: { label: "Backlog", variant: "danger" as const },
  today: { label: "Today", variant: "lamp" as const },
  upcoming: { label: "Upcoming", variant: "indigo" as const },
  pending: { label: "Pending", variant: "default" as const },
};

export function TaskStatusBadge({ task }: { task: Task }) {
  const status = getEffectiveStatus(task);
  const { label, variant } = CONFIG[status];
  return <Badge variant={variant}>{label}</Badge>;
}
