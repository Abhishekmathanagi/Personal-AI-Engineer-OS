"use client";

import { PanelLeft } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";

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
import { NAV_ITEMS } from "@/lib/navigation";
import { THEME_OPTIONS } from "@/lib/themes";

type CommandPaletteProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onToggleSidebar: () => void;
};

export function CommandPalette({ open, onOpenChange, onToggleSidebar }: CommandPaletteProps) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const isMac = useIsMac();

  function run(action: () => void) {
    onOpenChange(false);
    action();
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Command palette"
      description="Search for a page or an action"
      className="sm:max-w-lg"
    >
      <Command>
        <CommandInput placeholder="Type a page or action…" />
        <CommandList>
          <CommandEmpty>Nothing matches that search.</CommandEmpty>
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
