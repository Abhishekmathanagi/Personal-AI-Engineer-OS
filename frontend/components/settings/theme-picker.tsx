"use client";

import { useTheme } from "next-themes";

import { useClientValue } from "@/hooks/use-client-value";
import { THEME_OPTIONS } from "@/lib/themes";
import { cn } from "@/lib/utils";

export function ThemePicker() {
  const { theme, setTheme } = useTheme();
  // The saved theme is only known in the browser, so nothing is selected until then.
  const mounted = useClientValue(() => true, false);

  return (
    <fieldset className="rounded-xl border bg-card p-5">
      <legend className="sr-only">Theme</legend>
      <p aria-hidden className="text-sm font-medium">
        Theme
      </p>
      <p className="mt-1 text-sm text-muted-foreground">Saved in this browser.</p>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
          const selected = mounted && theme === value;
          return (
            <label
              key={value}
              className={cn(
                "flex cursor-pointer flex-col items-center gap-2 rounded-lg border px-3 py-4 text-sm transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring",
                selected
                  ? "border-primary bg-primary/10 text-foreground"
                  : "text-muted-foreground hover:border-foreground/25 hover:text-foreground",
              )}
            >
              <input
                type="radio"
                name="theme"
                value={value}
                checked={selected}
                onChange={() => setTheme(value)}
                className="sr-only"
              />
              <Icon aria-hidden className="size-4" />
              {label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
