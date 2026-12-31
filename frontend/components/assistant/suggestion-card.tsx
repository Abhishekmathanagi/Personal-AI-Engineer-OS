"use client";

import { Check, FolderKanban, Plus, Target } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAnswerSuggestion } from "@/hooks/use-assistant";
import { useOpenItem } from "@/hooks/use-open-item";
import { formatDay } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { GOAL_CATEGORIES, PRIORITIES, type Priority } from "@/lib/goals";
import { PROJECT_CATEGORIES } from "@/lib/projects";
import type { Suggestion } from "@/types/api";

const DUE_FORMAT = { day: "numeric", month: "short", year: "numeric" } as const;

/** What the card says. Everything that would be saved is shown, so nobody agrees to a surprise. */
function describe(suggestion: Suggestion): { title: string; details: string[] } {
  if (suggestion.kind === "goal") {
    const { title, category, priority, estimated_minutes, due_date } = suggestion.data;
    return {
      title,
      details: [
        GOAL_CATEGORIES[category],
        `${PRIORITIES[priority as Priority]} priority`,
        `Due ${formatDay(due_date, DUE_FORMAT)}`,
        ...(estimated_minutes ? [formatDuration(estimated_minutes * 60)] : []),
      ],
    };
  }
  const { name, category, tech_stack } = suggestion.data;
  return { title: name, details: [PROJECT_CATEGORIES[category], ...tech_stack] };
}

export function SuggestionCard({ suggestion }: { suggestion: Suggestion }) {
  const { id, kind, status, data, created_item_id } = suggestion;
  const answer = useAnswerSuggestion();
  const openItem = useOpenItem();
  const { title, details } = describe(suggestion);
  const Icon = kind === "goal" ? Target : FolderKanban;

  if (status === "dismissed") {
    return <li className="text-xs text-muted-foreground">Dismissed: {title}</li>;
  }
  return (
    <li className="flex flex-wrap items-start gap-3 rounded-lg border bg-background p-4">
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" />
      <div className="min-w-48 flex-1 text-sm">
        <p className="font-medium break-words">
          <span className="sr-only">Suggested {kind}: </span>
          {title}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">{details.join(", ")}</p>
        {data.description && (
          <p className="mt-2 break-words text-muted-foreground">{data.description}</p>
        )}
      </div>
      {status === "accepted" ? (
        <div className="flex items-center gap-2 text-sm">
          <span className="flex items-center gap-1.5 text-success">
            <Check aria-hidden className="size-4" />
            Added
          </span>
          {created_item_id && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void openItem({ kind, id: created_item_id, title })}
            >
              Open
            </Button>
          )}
        </div>
      ) : (
        <div className="flex gap-2">
          <Button
            size="sm"
            disabled={answer.isPending}
            onClick={() => answer.mutate({ id, answer: "accept" })}
          >
            <Plus aria-hidden />
            Add {kind}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={answer.isPending}
            onClick={() => answer.mutate({ id, answer: "dismiss" })}
          >
            Dismiss
          </Button>
        </div>
      )}
    </li>
  );
}
