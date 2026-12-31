"use client";

import { Pencil, Trash2 } from "lucide-react";

import { ConfirmButton } from "@/components/shared/confirm-button";
import { Button } from "@/components/ui/button";
import { useDeleteSession } from "@/hooks/use-study";
import { formatDateTime } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { SESSION_TYPES } from "@/lib/study";
import type { Session } from "@/types/api";

type SessionTableProps = { sessions: Session[]; onEdit: (session: Session) => void };

export function SessionTable({ sessions, onEdit }: SessionTableProps) {
  const deleteSession = useDeleteSession();

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-muted-foreground">
          <tr className="border-b [&>th]:py-2 [&>th]:pr-4 [&>th]:font-normal">
            <th>Subject</th>
            <th className="max-md:hidden">Started</th>
            <th className="max-md:hidden">Type</th>
            <th className="max-md:hidden">Understanding</th>
            <th className="text-right">Time</th>
            <th>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {sessions.map((session) => {
            const name = session.topic?.name ?? session.subject.name;
            return (
              <tr key={session.id} className="[&>td]:py-2.5 [&>td]:pr-4">
                <td className="w-full max-w-0 md:w-auto md:max-w-64">
                  <p className="truncate">{name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {session.learned || (session.topic && session.subject.name)}
                  </p>
                  <p className="text-xs text-muted-foreground md:hidden">
                    {formatDateTime(session.started_at)}
                  </p>
                </td>
                <td className="whitespace-nowrap text-muted-foreground max-md:hidden">
                  {formatDateTime(session.started_at)}
                </td>
                <td className="whitespace-nowrap text-muted-foreground max-md:hidden">
                  {SESSION_TYPES[session.session_type]}
                </td>
                <td className="text-muted-foreground tabular-nums max-md:hidden">
                  {session.understanding ? `${session.understanding} of 5` : "Not rated"}
                </td>
                <td className="text-right whitespace-nowrap tabular-nums">
                  {formatDuration(session.duration_seconds ?? 0)}
                </td>
                <td className="w-px pr-0! whitespace-nowrap text-muted-foreground">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Edit ${name} session`}
                    onClick={() => onEdit(session)}
                  >
                    <Pencil aria-hidden />
                  </Button>
                  <ConfirmButton
                    title="Delete this session?"
                    description="Its time will be taken off your totals and streak."
                    confirmLabel="Delete session"
                    onConfirm={() => deleteSession.mutate(session.id)}
                  >
                    <Button variant="ghost" size="icon-sm" aria-label={`Delete ${name} session`}>
                      <Trash2 aria-hidden />
                    </Button>
                  </ConfirmButton>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
