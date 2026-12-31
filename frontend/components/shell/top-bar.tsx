"use client";

import { Menu, Search } from "lucide-react";
import { usePathname } from "next/navigation";

import { NotificationsMenu } from "@/components/shell/notifications-menu";
import { TimerPill } from "@/components/shell/timer-pill";
import { UserMenu } from "@/components/shell/user-menu";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { useIsMac } from "@/hooks/use-client-value";
import { findNavGroup, findNavItem } from "@/lib/navigation";

type TopBarProps = { onOpenMobileNav: () => void; onOpenPalette: () => void };

export function TopBar({ onOpenMobileNav, onOpenPalette }: TopBarProps) {
  const pathname = usePathname();
  const isMac = useIsMac();
  const group = findNavGroup(pathname);
  const item = findNavItem(pathname);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur-md sm:px-6 print:hidden">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        aria-label="Open navigation"
        onClick={onOpenMobileNav}
      >
        <Menu aria-hidden />
      </Button>
      <Breadcrumb className="min-w-0">
        <BreadcrumbList className="flex-nowrap">
          {group && (
            <>
              <BreadcrumbItem className="hidden sm:inline-flex">{group.label}</BreadcrumbItem>
              <BreadcrumbSeparator className="hidden sm:block" />
            </>
          )}
          <BreadcrumbItem className="min-w-0">
            <BreadcrumbPage className="truncate font-medium">
              {item?.title ?? "Page not found"}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <div className="ml-auto flex items-center gap-1.5">
        <TimerPill />
        <Button
          variant="outline"
          onClick={onOpenPalette}
          aria-label="Open command palette"
          className="text-muted-foreground md:w-56 md:justify-start"
        >
          <Search aria-hidden />
          <span className="hidden md:inline">Search or jump to…</span>
          <Kbd className="ml-auto hidden md:inline-flex">{isMac ? "⌘K" : "Ctrl K"}</Kbd>
        </Button>
        <NotificationsMenu />
        <UserMenu />
      </div>
    </header>
  );
}
