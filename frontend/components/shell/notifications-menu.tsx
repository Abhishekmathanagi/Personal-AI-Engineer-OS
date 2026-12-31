"use client";

import {
  Bell,
  BellOff,
  BriefcaseBusiness,
  Flame,
  FolderKanban,
  Target,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useMarkRead, useNotifications } from "@/hooks/use-notifications";
import { useOpenItem } from "@/hooks/use-open-item";
import { formatDateTime } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Notification, NotificationKind } from "@/types/api";

const ICONS: Record<NotificationKind, LucideIcon> = {
  goal: Target,
  project: FolderKanban,
  application: BriefcaseBusiness,
  streak: Flame,
};

export function NotificationsMenu() {
  const [open, setOpen] = useState(false);
  const query = useNotifications();
  const markRead = useMarkRead();
  const openItem = useOpenItem();
  const items = query.data ?? [];
  const unread = items.filter(({ read }) => !read);

  function openNotification(item: Notification) {
    setOpen(false);
    if (!item.read) markRead.mutate([item.key]);
    void openItem(item);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={unread.length > 0 ? `Notifications, ${unread.length} unread` : "Notifications"}
        >
          <Bell aria-hidden />
          {unread.length > 0 && (
            <span
              aria-hidden
              className="absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[0.625rem] font-medium text-primary-foreground tabular-nums"
            >
              {unread.length}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        collisionPadding={16}
        className="w-80 max-w-[calc(100vw-2rem)] gap-0 p-0"
      >
        {items.length > 0 ? (
          <>
            <div className="flex h-11 items-center justify-between border-b px-4">
              <p className="text-sm font-medium">Notifications</p>
              {unread.length > 0 && (
                <Button
                  variant="link"
                  className="h-auto p-0 text-xs text-muted-foreground"
                  disabled={markRead.isPending}
                  onClick={() => markRead.mutate(unread.map(({ key }) => key))}
                >
                  Mark all as read
                </Button>
              )}
            </div>
            <ul className="max-h-96 overflow-y-auto p-1.5">
              {items.map((item) => (
                <NotificationRow key={item.key} item={item} onOpen={openNotification} />
              ))}
            </ul>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
            <BellOff aria-hidden className="size-5 text-muted-foreground" />
            <p className="text-sm font-medium">
              {query.isError ? "Notifications didn't load" : "No notifications"}
            </p>
            <p className="text-xs text-muted-foreground">
              {query.isError
                ? query.error.message
                : "Deadlines, interviews and follow-ups will show up here."}
            </p>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

type NotificationRowProps = { item: Notification; onOpen: (item: Notification) => void };

function NotificationRow({ item, onOpen }: NotificationRowProps) {
  const Icon = ICONS[item.kind];
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(item)}
        className="flex w-full items-start gap-3 rounded-md px-2.5 py-2 text-left text-sm transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Icon
          aria-hidden
          className={cn("mt-0.5 size-4 shrink-0", item.read ? "text-muted-foreground" : "text-brand")}
        />
        <span className="min-w-0 flex-1">
          <span className={cn("block break-words", item.read && "text-muted-foreground")}>
            {item.title}
          </span>
          <span
            className={cn(
              "block text-xs break-words",
              item.late ? "text-destructive" : "text-muted-foreground",
            )}
          >
            {item.detail}
            {item.at && `, ${formatDateTime(item.at)}`}
          </span>
        </span>
        {!item.read && (
          <span role="img" aria-label="Unread" className="mt-1.5 size-2 rounded-full bg-primary" />
        )}
      </button>
    </li>
  );
}
