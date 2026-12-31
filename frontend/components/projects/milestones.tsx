"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { z } from "zod";

import { ConfirmButton } from "@/components/shared/confirm-button";
import { TextField } from "@/components/shared/fields";
import { FormDialog } from "@/components/shared/form-dialog";
import { Panel } from "@/components/shared/panel";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useDeleteMilestone, useSaveMilestone } from "@/hooks/use-projects";
import { useToday } from "@/hooks/use-today";
import { relativeDay } from "@/lib/dates";
import { optionalDay, requiredText } from "@/lib/forms";
import { cn } from "@/lib/utils";
import type { Milestone, ProjectDetail } from "@/types/api";

const schema = z.object({
  title: requiredText("Give the milestone a name.", 200),
  due_date: optionalDay,
});

export function Milestones({ project }: { project: ProjectDetail }) {
  const today = useToday();
  const saveMilestone = useSaveMilestone(project.id);
  const deleteMilestone = useDeleteMilestone(project.id);
  const [dialog, setDialog] = useState<{ open: boolean; milestone?: Milestone }>({ open: false });
  const { milestone } = dialog;

  return (
    <Panel
      title="Milestones"
      actions={
        <Button variant="outline" size="sm" onClick={() => setDialog({ open: true })}>
          <Plus aria-hidden />
          Add milestone
        </Button>
      }
    >
      {project.milestones.length > 0 ? (
        <ul className="grid gap-3">
          {project.milestones.map((item) => {
            const done = item.completed_at !== null;
            const late = !done && item.due_date !== null && item.due_date < today;
            return (
              <li key={item.id} className="flex items-start gap-3">
                <Checkbox
                  className="mt-0.5"
                  checked={done}
                  disabled={saveMilestone.isPending}
                  aria-label={`Reached ${item.title}`}
                  onCheckedChange={(checked) =>
                    saveMilestone.mutate({ id: item.id, completed: checked === true })
                  }
                />
                <div className="min-w-0 flex-1 text-sm">
                  <p className={cn("break-words", done && "text-muted-foreground line-through")}>
                    {item.title}
                  </p>
                  {item.due_date && (
                    <p className={cn("text-xs text-muted-foreground", late && "text-destructive")}>
                      {late && "Overdue: "}
                      {relativeDay(item.due_date, today)}
                    </p>
                  )}
                </div>
                <div className="flex text-muted-foreground">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Edit ${item.title}`}
                    onClick={() => setDialog({ open: true, milestone: item })}
                  >
                    <Pencil aria-hidden />
                  </Button>
                  <ConfirmButton
                    title="Delete this milestone?"
                    description={`"${item.title}" will be gone for good.`}
                    confirmLabel="Delete milestone"
                    onConfirm={() => deleteMilestone.mutate(item.id)}
                  >
                    <Button variant="ghost" size="icon-sm" aria-label={`Delete ${item.title}`}>
                      <Trash2 aria-hidden />
                    </Button>
                  </ConfirmButton>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-pretty text-muted-foreground">
          Mark the big steps, such as a first working demo.
        </p>
      )}
      <FormDialog
        open={dialog.open}
        onClose={() => setDialog({ ...dialog, open: false })}
        title={milestone ? "Edit milestone" : "New milestone"}
        description="A big step you'll be able to show someone."
        submitLabel={milestone ? "Save milestone" : "Add milestone"}
        successMessage={milestone ? "Milestone saved" : "Milestone added"}
        schema={schema}
        defaultValues={{ title: milestone?.title ?? "", due_date: milestone?.due_date ?? "" }}
        onSubmit={(values) => saveMilestone.mutateAsync({ id: milestone?.id, ...values })}
      >
        <TextField name="title" label="Milestone" placeholder="First working demo" autoFocus />
        <TextField name="due_date" label="Due" type="date" />
      </FormDialog>
    </Panel>
  );
}
