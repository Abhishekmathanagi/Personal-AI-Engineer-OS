"use client";

import { Panel } from "@/components/shared/panel";
import { Checkbox } from "@/components/ui/checkbox";
import { useMe, useUpdateMe } from "@/hooks/use-me";
import type { NotificationKind } from "@/types/api";

const KINDS: Record<NotificationKind, { label: string; description: string }> = {
  goal: { label: "Goals", description: "Due today or tomorrow, or late" },
  project: { label: "Projects", description: "Deadlines, tasks and milestones" },
  application: { label: "Job search", description: "Interviews and follow-ups" },
  streak: { label: "Study streak", description: "Before a streak ends, and when it gets long" },
};

export function NotificationSettings() {
  const { data: user } = useMe();
  const updateMe = useUpdateMe();
  if (!user) return null; // the profile above already shows loading and errors
  const muted = user.muted_notifications;

  return (
    <Panel title="Notifications" description="What the bell at the top reminds you about.">
      <ul className="grid gap-4 sm:grid-cols-2">
        {(Object.keys(KINDS) as NotificationKind[]).map((kind) => (
          <li key={kind}>
            <label className="flex items-start gap-3 text-sm">
              <Checkbox
                className="mt-0.5"
                checked={!muted.includes(kind)}
                disabled={updateMe.isPending}
                onCheckedChange={(checked) =>
                  updateMe.mutate({
                    muted_notifications: checked
                      ? muted.filter((item) => item !== kind)
                      : [...muted, kind],
                  })
                }
              />
              <span>
                {KINDS[kind].label}
                <span className="block text-muted-foreground">{KINDS[kind].description}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
