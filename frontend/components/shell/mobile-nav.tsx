"use client";

import { BrandMark, BrandName } from "@/components/shell/brand";
import { SidebarNav } from "@/components/shell/sidebar-nav";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

type MobileNavProps = { open: boolean; onOpenChange: (open: boolean) => void };

export function MobileNav({ open, onOpenChange }: MobileNavProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-72 bg-sidebar p-0">
        <SheetHeader className="sr-only">
          <SheetTitle>Navigation</SheetTitle>
          <SheetDescription>Move between pages</SheetDescription>
        </SheetHeader>
        <div className="flex h-14 items-center gap-3 px-4">
          <BrandMark />
          <BrandName />
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-6">
          <SidebarNav indicatorId="mobile-active" onNavigate={() => onOpenChange(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
