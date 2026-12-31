"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { GoalDialogProvider } from "@/components/goals/goal-dialog";
import { CommandPalette } from "@/components/shell/command-palette";
import { MobileNav } from "@/components/shell/mobile-nav";
import { Sidebar } from "@/components/shell/sidebar";
import { TimezoneSync } from "@/components/shell/timezone-sync";
import { TopBar } from "@/components/shell/top-bar";
import { useSidebarCollapsed } from "@/hooks/use-sidebar-collapsed";
import { hasShell } from "@/lib/routes";

/** Adds the sidebar and top bar, except on pages such as login. */
export function AppShell({ children }: { children: React.ReactNode }) {
  if (!hasShell(usePathname())) return children;
  return (
    <GoalDialogProvider>
      <Workspace>{children}</Workspace>
    </GoalDialogProvider>
  );
}

function Workspace({ children }: { children: React.ReactNode }) {
  const [collapsed, toggleSidebar] = useSidebarCollapsed();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      } else if (key === "b") {
        event.preventDefault();
        toggleSidebar();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleSidebar]);

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <TimezoneSync />
      <Sidebar collapsed={collapsed} onToggle={toggleSidebar} />
      <MobileNav open={mobileOpen} onOpenChange={setMobileOpen} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          onOpenMobileNav={() => setMobileOpen(true)}
          onOpenPalette={() => setPaletteOpen(true)}
        />
        <main id="main" tabIndex={-1} className="flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8 print:p-0">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        onToggleSidebar={toggleSidebar}
      />
    </div>
  );
}
