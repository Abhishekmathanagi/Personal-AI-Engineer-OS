"use client";

import { Bell, BellOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function NotificationsMenu() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Notifications">
          <Bell aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72">
        <div className="flex flex-col items-center gap-2 py-6 text-center">
          <BellOff aria-hidden className="size-5 text-muted-foreground" />
          <p className="text-sm font-medium">No notifications</p>
          <p className="text-xs text-muted-foreground">
            Deadlines, interviews and follow-ups will show up here.
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}
