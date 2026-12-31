"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

type LinkTabsProps = { label: string; links: { href: string; label: string }[] };

/** Looks like tabs, but each one is a page with its own address. */
export function LinkTabs({ label, links }: LinkTabsProps) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className="mb-6 inline-flex rounded-lg bg-muted p-1 text-sm">
      {links.map(({ href, label: text }) => {
        const current = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-1 font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
              current
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground transition-colors hover:text-foreground",
            )}
          >
            {text}
          </Link>
        );
      })}
    </nav>
  );
}
