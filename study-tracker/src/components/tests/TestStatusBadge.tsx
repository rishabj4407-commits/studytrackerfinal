import { Badge } from "@/components/ui/Badge";
import type { TestRecord } from "@/types";
import { getEffectiveTestStatus } from "@/lib/testStats";

const CONFIG = {
  completed: { label: "Completed", variant: "success" as const },
  missed: { label: "Missed", variant: "danger" as const },
  upcoming: { label: "Upcoming", variant: "indigo" as const },
};

export function TestStatusBadge({ test }: { test: TestRecord }) {
  const status = getEffectiveTestStatus(test);
  const { label, variant } = CONFIG[status];
  return <Badge variant={variant}>{label}</Badge>;
}
