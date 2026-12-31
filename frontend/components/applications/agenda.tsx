"use client";

import { BellRing, CalendarDays } from "lucide-react";
import Link from "next/link";

import { Panel } from "@/components/shared/panel";
import { QueryState } from "@/components/shared/query-state";
import { useAgenda } from "@/hooks/use-applications";
import { useToday } from "@/hooks/use-today";
import { formatDateTime, relativeDay } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { AgendaItem } from "@/types/api";

/** Interviews ahead and follow-ups that are due. */
export function Agenda() {
  const query = useAgenda();
  return (
    <Panel title="Interviews and follow-ups">
      <QueryState query={query} errorTitle="Your agenda didn't load" skeletonClassName="h-24">
        {(items) =>
          items.length > 0 ? (
            <ul className="grid gap-4">
              {items.map((item) => (
                <AgendaRow key={`${item.kind}-${item.application_id}-${item.at}`} item={item} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nothing in the next two weeks. Set a follow-up date on an application to be reminded.
            </p>
          )
        }
      </QueryState>
    </Panel>
  );
}

function AgendaRow({ item }: { item: AgendaItem }) {
  const today = useToday();
  const late = item.day < today;
  const Icon = item.kind === "interview" ? CalendarDays : BellRing;
  return (
    <li className="flex items-start gap-3 text-sm">
      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-brand">
        <Icon aria-hidden className="size-3.5" />
      </span>
      <div className="min-w-0">
        <p className="break-words">
          <span className="text-muted-foreground">
            {item.kind === "interview" ? item.round_name : "Follow up with"}
          </span>{" "}
          <Link href={`/applications/${item.application_id}`} className="hover:underline">
            {item.company}
          </Link>
        </p>
        <p className={cn("mt-0.5 text-xs text-muted-foreground", late && "text-destructive")}>
          {late && "Overdue: "}
          {item.at ? formatDateTime(item.at) : relativeDay(item.day, today)}
        </p>
      </div>
    </li>
  );
}
