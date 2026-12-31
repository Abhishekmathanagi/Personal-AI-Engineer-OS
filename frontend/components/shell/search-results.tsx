"use client";

import {
  BookOpen,
  BriefcaseBusiness,
  Code,
  FolderKanban,
  ListTodo,
  Target,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

import { CommandGroup, CommandItem } from "@/components/ui/command";
import { formatDay } from "@/lib/dates";
import type { SearchResult } from "@/types/api";

const KINDS: Record<SearchResult["kind"], { icon: LucideIcon; label: string }> = {
  project: { icon: FolderKanban, label: "Project" },
  task: { icon: ListTodo, label: "Task" },
  application: { icon: BriefcaseBusiness, label: "Application" },
  skill: { icon: TrendingUp, label: "Skill" },
  goal: { icon: Target, label: "Goal" },
  session: { icon: BookOpen, label: "Study session" },
  problem: { icon: Code, label: "DSA problem" },
};

type SearchResultsProps = {
  /** The text these results belong to. */
  text: string;
  results: SearchResult[];
  onOpen: (result: SearchResult) => void;
};

export function SearchResults({ text, results, onOpen }: SearchResultsProps) {
  if (results.length === 0) return null;
  return (
    <CommandGroup heading="Your work">
      {results.map((result) => {
        const { icon: Icon, label } = KINDS[result.kind];
        return (
          <CommandItem
            key={`${text}-${result.id}`}
            // The palette filters by this value. The backend may have matched the notes, so the
            // searched text is included to keep every result.
            value={`${text} ${result.title} ${result.id}`}
            onSelect={() => onOpen(result)}
          >
            <Icon aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block truncate">{result.title}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {[label, result.detail, result.day && formatDay(result.day)]
                  .filter(Boolean)
                  .join(", ")}
              </span>
            </span>
          </CommandItem>
        );
      })}
    </CommandGroup>
  );
}
