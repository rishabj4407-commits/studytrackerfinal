import { Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Sidebar } from "./Sidebar";
import { MobileHeader } from "./MobileHeader";
import { MobileNav } from "./MobileNav";

// Every page route renders inside <main> via <Outlet />. Below the
// `md` breakpoint the full Sidebar is replaced by MobileHeader (top)
// + MobileNav (bottom tab bar), matching iPad-portrait/phone
// conventions; `md:` and up keeps the persistent sidebar.
export function Layout() {
  const location = useLocation();

  return (
    <div className="flex min-h-dvh flex-col bg-ink-950 md:flex-row">
      <Sidebar />
      <MobileHeader />
      <main className="scrollbar-thin flex-1 overflow-y-auto px-4 pb-20 pt-4 sm:px-6 md:px-10 md:py-8 md:pb-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
      <MobileNav />
    </div>
  );
}
