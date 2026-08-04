import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  ListChecks,
  BarChart3,
  ClipboardCheck,
  CalendarDays,
  Settings,
  ChevronsLeft,
  Wifi,
  WifiOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/store/useUiStore";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { Logo } from "@/components/Logo";
import { UndoRedoControls } from "@/components/history/UndoRedoControls";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/tasks", label: "Tasks", icon: ListChecks },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/tests", label: "Tests", icon: ClipboardCheck },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useUiStore();
  const online = useOnlineStatus();

  return (
    <motion.aside
      initial={false}
      animate={{ width: sidebarCollapsed ? 72 : 240 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="glass sticky top-0 hidden h-dvh flex-col justify-between rounded-none border-y-0 border-l-0 p-3 md:flex"
    >
      <div>
        <div className="mb-6 flex items-center justify-between px-2 pt-1">
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="lamp-halo relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-lamp/10">
              <Logo size={18} />
            </div>
            {!sidebarCollapsed && (
              <span className="font-display truncate text-[15px] font-medium tracking-wide">
                PrepPilot
              </span>
            )}
          </div>
        </div>

        <nav className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-lamp/10 text-lamp-soft"
                    : "text-text-muted hover:bg-glass-fill hover:text-text-primary"
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={cn("h-[18px] w-[18px] shrink-0", isActive && "text-lamp")}
                    strokeWidth={1.75}
                  />
                  {!sidebarCollapsed && <span className="truncate">{label}</span>}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="flex flex-col gap-2 px-1 pb-1">
        <UndoRedoControls className={cn("justify-center", !sidebarCollapsed && "justify-start px-1")} />

        <div
          className={cn(
            "flex items-center gap-2 rounded-xl px-2 py-2 text-xs text-text-faint",
            !sidebarCollapsed && "glass"
          )}
          title={online ? "Online" : "Offline — changes save locally"}
        >
          {online ? (
            <Wifi className="h-3.5 w-3.5 text-success" strokeWidth={1.75} />
          ) : (
            <WifiOff className="h-3.5 w-3.5 text-text-faint" strokeWidth={1.75} />
          )}
          {!sidebarCollapsed && <span>{online ? "Online" : "Offline"}</span>}
        </div>

        <button
          onClick={toggleSidebar}
          className="flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-text-muted transition-colors hover:bg-glass-fill hover:text-text-primary"
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <ChevronsLeft
            className={cn("h-4 w-4 transition-transform", sidebarCollapsed && "rotate-180")}
          />
          {!sidebarCollapsed && <span className="text-sm">Collapse</span>}
        </button>
      </div>
    </motion.aside>
  );
}
