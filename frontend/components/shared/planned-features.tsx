import { CircleDashed } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { NavItem } from "@/lib/navigation";

/** Says honestly what isn't built yet. Remove it from a page once its features exist. */
export function PlannedFeatures({ item }: { item: NavItem }) {
  return (
    <section aria-labelledby="planned-heading" className="mt-6 rounded-xl border bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="planned-heading" className="text-sm font-medium">
          Planned for this page
        </h2>
        <Badge variant="secondary">Phase {item.phase}</Badge>
      </div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-3">
        {item.highlights.map((highlight) => (
          <li key={highlight} className="flex items-start gap-2 text-sm text-muted-foreground">
            <CircleDashed aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" />
            {highlight}
          </li>
        ))}
      </ul>
    </section>
  );
}
