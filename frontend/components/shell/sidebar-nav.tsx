"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { indicator, quick } from "@/lib/motion";
import { isActiveRoute, NAV_GROUPS, type NavItem } from "@/lib/navigation";
import { cn } from "@/lib/utils";

type SidebarNavProps = {
  collapsed?: boolean;
  /** Keeps the desktop and mobile highlights from animating into each other. */
  indicatorId: string;
  onNavigate?: () => void;
};

export function SidebarNav({ collapsed = false, indicatorId, onNavigate }: SidebarNavProps) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="flex flex-col gap-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <div className="mb-1 flex h-5 items-center px-2.5">
            {collapsed ? (
              <span aria-hidden className="h-px w-full bg-sidebar-border" />
            ) : (
              <span className="text-[0.6875rem] font-medium tracking-wider text-muted-foreground uppercase">
                {group.label}
              </span>
            )}
          </div>
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => (
              <li key={item.href}>
                <SidebarLink
                  item={item}
                  active={isActiveRoute(pathname, item.href)}
                  collapsed={collapsed}
                  indicatorId={indicatorId}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

type SidebarLinkProps = {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  indicatorId: string;
  onNavigate?: () => void;
};

function SidebarLink({ item, active, collapsed, indicatorId, onNavigate }: SidebarLinkProps) {
  const Icon = item.icon;
  const link = (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? item.title : undefined}
      className={cn(
        "group relative flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active
          ? "font-medium text-foreground"
          : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
      )}
    >
      {active && (
        <motion.span
          layoutId={indicatorId}
          transition={indicator}
          className="absolute inset-0 rounded-lg border border-primary/25 bg-primary/12"
        />
      )}
      <Icon
        aria-hidden
        className={cn(
          "relative size-4 shrink-0 transition-transform duration-200 group-hover:scale-110",
          active && "text-brand",
        )}
      />
      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.span
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -6 }}
            transition={quick}
            className="relative truncate"
          >
            {item.title}
          </motion.span>
        )}
      </AnimatePresence>
    </Link>
  );

  if (!collapsed) return link;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={8}>
        {item.title}
      </TooltipContent>
    </Tooltip>
  );
}
