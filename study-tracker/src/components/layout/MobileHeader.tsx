import { Wifi, WifiOff } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { Logo } from "@/components/Logo";
import { UndoRedoControls } from "@/components/history/UndoRedoControls";

const TITLES: Record<string, string> = {
  "/": "Dashboard",
  "/tasks": "Tasks",
  "/analytics": "Analytics",
  "/tests": "Tests",
  "/calendar": "Calendar",
  "/settings": "Settings",
};

// Compact header for phones/narrow viewports — the full Sidebar is
// hidden below the `md` breakpoint, and MobileNav (bottom tab bar)
// takes over primary navigation, so this only needs to show context.
export function MobileHeader() {
  const { pathname } = useLocation();
  const online = useOnlineStatus();

  return (
    <header className="glass sticky top-0 z-20 flex items-center gap-2 rounded-none border-x-0 border-t-0 px-4 py-3 md:hidden">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-lamp/10">
        <Logo size={15} />
      </div>
      <span className="font-display text-sm font-medium tracking-wide">PrepPilot</span>
      <UndoRedoControls className="ml-auto" />
      <span className="flex items-center gap-1.5 text-xs text-text-faint">
        {online ? (
          <Wifi className="h-3.5 w-3.5 text-success" strokeWidth={1.75} />
        ) : (
          <WifiOff className="h-3.5 w-3.5" strokeWidth={1.75} />
        )}
        {TITLES[pathname] ?? ""}
      </span>
    </header>
  );
}
