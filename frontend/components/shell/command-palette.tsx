"use client";

import { PanelLeft, Play, Plus } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useGoalDialog } from "@/components/goals/goal-dialog";
import { SearchResults } from "@/components/shell/search-results";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { useIsMac } from "@/hooks/use-client-value";
import { useDebounced } from "@/hooks/use-debounced";
import { useOpenItem } from "@/hooks/use-open-item";
import { SEARCH_MIN, useSearch } from "@/hooks/use-search";
import { NAV_ITEMS } from "@/lib/navigation";
import { THEME_OPTIONS } from "@/lib/themes";

const ADD_LINKS: { label: string; href: string; keywords?: string[] }[] = [
  { label: "Add project", href: "/projects?new=1" },
  { label: "Add application", href: "/applications?new=1", keywords: ["job"] },
  { label: "Add skill", href: "/skills?new=1" },
  { label: "Log DSA problem", href: "/study-tracker/problems?new=1", keywords: ["leetcode"] },
];

type CommandPaletteProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onToggleSidebar: () => void;
};

export function CommandPalette({ open, onOpenChange, onToggleSidebar }: CommandPaletteProps) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const isMac = useIsMac();
  const openGoalDialog = useGoalDialog();
  const openItem = useOpenItem();
  const [text, setText] = useState("");
  const settled = useDebounced(text.trim(), 200);
  const search = useSearch(settled);
  const searching = text.trim().length >= SEARCH_MIN;
  const waiting = searching && (settled !== text.trim() || search.isFetching);

  function run(action: () => void) {
    onOpenChange(false);
    setText("");
    action();
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setText("");
        onOpenChange(next);
      }}
      title="Command palette"
      description="Search your work, or jump to a page or an action"
      className="sm:max-w-lg"
    >
      <Command>
        <CommandInput
          placeholder="Search your work, pages and actions…"
          maxLength={100}
          value={text}
          onValueChange={setText}
        />
        <CommandList>
          <CommandEmpty>
            {waiting
              ? "Searching…"
              : searching && search.isError
                ? "The search didn't work. Check that the backend is running."
                : "Nothing matches that search."}
          </CommandEmpty>
          {searching && search.data && (
            <SearchResults
              text={settled}
              results={search.data}
              onOpen={(result) => run(() => void openItem(result))}
            />
          )}
          <CommandGroup heading="Actions">
            <CommandItem value="Add goal" onSelect={() => run(() => openGoalDialog())}>
              <Plus aria-hidden />
              Add goal
            </CommandItem>
            <CommandItem
              value="Start studying"
              keywords={["timer", "session"]}
              onSelect={() => run(() => router.push("/study-tracker"))}
            >
              <Play aria-hidden />
              Start studying
            </CommandItem>
            {ADD_LINKS.map(({ label, href, keywords }) => (
              <CommandItem
                key={href}
                value={label}
                keywords={keywords}
                onSelect={() => run(() => router.push(href))}
              >
                <Plus aria-hidden />
                {label}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Go to">
            {NAV_ITEMS.map(({ href, title, icon: Icon, description }) => (
              <CommandItem
                key={href}
                value={title}
                keywords={[description]}
                onSelect={() => run(() => router.push(href))}
              >
                <Icon aria-hidden />
                {title}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Appearance">
            {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
              <CommandItem
                key={value}
                value={`${label} theme`}
                onSelect={() => run(() => setTheme(value))}
              >
                <Icon aria-hidden />
                {label} theme
              </CommandItem>
            ))}
            <CommandItem
              value="Toggle sidebar"
              className="max-lg:hidden"
              onSelect={() => run(onToggleSidebar)}
            >
              <PanelLeft aria-hidden />
              Toggle sidebar
              <CommandShortcut>{isMac ? "⌘B" : "Ctrl B"}</CommandShortcut>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
