import { Terminal } from "lucide-react";

export function BrandMark() {
  return (
    <span
      aria-hidden
      className="grid size-8 shrink-0 place-items-center rounded-lg bg-linear-to-br from-primary to-info text-white shadow-[0_0_20px_-6px_var(--primary)]"
    >
      <Terminal className="size-4" />
    </span>
  );
}

export function BrandName() {
  return (
    <span className="min-w-0 leading-tight whitespace-nowrap">
      <span className="block text-sm font-semibold tracking-tight">AI Engineer OS</span>
      <span className="block text-xs text-muted-foreground">Personal workspace</span>
    </span>
  );
}
