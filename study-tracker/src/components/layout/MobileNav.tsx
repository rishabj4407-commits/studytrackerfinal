import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  ListChecks,
  BarChart3,
  ClipboardCheck,
  CalendarDays,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/", label: "Home", icon: LayoutDashboard, end: true },
  { to: "/tasks", label: "Tasks", icon: ListChecks },
  { to: "/analytics", label: "Stats", icon: BarChart3 },
  { to: "/tests", label: "Tests", icon: ClipboardCheck },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/settings", label: "Settings", icon: Settings },
];

// Fixed bottom tab bar for phones/narrow viewports. Respects the
// device safe-area inset so it clears the iPhone/iPad home indicator.
export function MobileNav() {
  return (
    <nav
      className="glass fixed inset-x-0 bottom-0 z-20 flex justify-around rounded-none border-x-0 border-b-0 px-1 md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium"
        >
          {({ isActive }) => (
            <>
              <Icon
                className={cn("h-5 w-5", isActive ? "text-lamp" : "text-text-faint")}
                strokeWidth={1.75}
              />
              <span className={isActive ? "text-lamp-soft" : "text-text-faint"}>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
