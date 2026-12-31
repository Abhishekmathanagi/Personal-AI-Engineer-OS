"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { motion } from "motion/react";

import { BrandMark, BrandName } from "@/components/shell/brand";
import { SidebarNav } from "@/components/shell/sidebar-nav";
import { Button } from "@/components/ui/button";
import { smooth } from "@/lib/motion";

const EXPANDED_WIDTH = 248;
const COLLAPSED_WIDTH = 61;

type SidebarProps = { collapsed: boolean; onToggle: () => void };

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <motion.aside
      data-testid="sidebar"
      data-collapsed={collapsed}
      initial={false}
      animate={{ width: collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH }}
      transition={smooth}
      className="sticky top-0 hidden h-dvh shrink-0 flex-col overflow-hidden border-r border-sidebar-border bg-sidebar lg:flex print:hidden"
    >
      <div className="flex h-14 shrink-0 items-center gap-3 px-3.5">
        <BrandMark />
        {!collapsed && <BrandName />}
      </div>
      <div className="flex-1 overflow-x-hidden overflow-y-auto px-3 py-3">
        <SidebarNav collapsed={collapsed} indicatorId="sidebar-active" />
      </div>
      <div className="border-t border-sidebar-border p-3">
        <Button
          variant="ghost"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="h-9 w-full justify-start gap-3 px-2.5 text-muted-foreground aria-expanded:bg-transparent aria-expanded:text-muted-foreground aria-expanded:hover:bg-muted/50 aria-expanded:hover:text-foreground"
        >
          <ToggleIcon aria-hidden />
          {!collapsed && <span>Collapse</span>}
        </Button>
      </div>
    </motion.aside>
  );
}
