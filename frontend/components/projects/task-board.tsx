"use client";

import { CalendarClock, Flag, Plus } from "lucide-react";
import { useState } from "react";
import { z } from "zod";

import { Board } from "@/components/shared/board";
import { ConfirmButton } from "@/components/shared/confirm-button";
import { SelectField, TextAreaField, TextField } from "@/components/shared/fields";
import { FormDialog } from "@/components/shared/form-dialog";
import { Panel } from "@/components/shared/panel";
import { Button } from "@/components/ui/button";
import { useDeleteTask, useSaveTask } from "@/hooks/use-projects";
import { useToday } from "@/hooks/use-today";
import { relativeDay, type Day } from "@/lib/dates";
import { optionalDay, optionalText, priorityChoice, requiredText } from "@/lib/forms";
import { PRIORITIES, PRIORITY_OPTIONS } from "@/lib/goals";
import { TASK_STATUSES } from "@/lib/projects";
import { cn } from "@/lib/utils";
import { taskStatusSchema, type ProjectDetail, type Task } from "@/types/api";

export function TaskBoard({ project }: { project: ProjectDetail }) {
  const today = useToday();
  const saveTask = useSaveTask(project.id);
  const [dialog, setDialog] = useState<{ open: boolean; task?: Task }>({ open: false });

  return (
    <Panel
      title="Tasks"
      description="Drag a card to move it, or use its menu."
      actions={
        <Button onClick={() => setDialog({ open: true })}>
          <Plus aria-hidden />
          Add task
        </Button>
      }
    >
      <Board
        label="Task board"
        columns={TASK_STATUSES}
        items={project.tasks}
        itemName={(task) => task.title}
        onMove={(task, status) => saveTask.mutateAsync({ id: task.id, status })}
        renderCard={(task) => (
          <TaskCard task={task} today={today} onEdit={() => setDialog({ open: true, task })} />
        )}
      />
      <TaskDialog
        projectId={project.id}
        open={dialog.open}
        task={dialog.task}
        onClose={() => setDialog({ ...dialog, open: false })}
      />
    </Panel>
  );
}

type TaskCardProps = { task: Task; today: Day; onEdit: () => void };

function TaskCard({ task, today, onEdit }: TaskCardProps) {
  const late = task.due_date !== null && task.due_date < today && task.status !== "done";
  return (
    <>
      <button
        type="button"
        onClick={onEdit}
        className={cn(
          "rounded text-left text-sm break-words outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring",
          task.status === "done" && "text-muted-foreground line-through",
        )}
      >
        {task.title}
      </button>
      <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Flag
            aria-hidden
            className={cn("size-3", task.priority === 3 && "fill-current text-warning")}
          />
          {PRIORITIES[task.priority]}
        </span>
        {task.due_date && (
          <span className={cn("flex items-center gap-1", late && "text-destructive")}>
            <CalendarClock aria-hidden className="size-3" />
            {late && "Overdue: "}
            {relativeDay(task.due_date, today)}
          </span>
        )}
      </p>
    </>
  );
}

const schema = z.object({
  title: requiredText("Give the task a name.", 200),
  description: optionalText(),
  status: taskStatusSchema,
  priority: priorityChoice,
  due_date: optionalDay,
});

type TaskDialogProps = { projectId: string; open: boolean; task?: Task; onClose: () => void };

function TaskDialog({ projectId, open, task, onClose }: TaskDialogProps) {
  const saveTask = useSaveTask(projectId);
  const deleteTask = useDeleteTask(projectId);

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={task ? "Edit task" : "New task"}
      description="Keep it small enough to finish in one sitting."
      submitLabel={task ? "Save task" : "Add task"}
      successMessage={task ? "Task saved" : "Task added"}
      schema={schema}
      defaultValues={{
        title: task?.title ?? "",
        description: task?.description ?? "",
        status: task?.status ?? "todo",
        priority: String(task?.priority ?? 2) as "2",
        due_date: task?.due_date ?? "",
      }}
      onSubmit={(values) => saveTask.mutateAsync({ id: task?.id, ...values })}
      extraActions={
        task && (
          <ConfirmButton
            title="Delete this task?"
            description={`"${task.title}" will be gone for good.`}
            confirmLabel="Delete task"
            onConfirm={() => deleteTask.mutate(task.id, { onSuccess: onClose })}
          >
            <Button type="button" variant="ghost" className="text-destructive">
              Delete
            </Button>
          </ConfirmButton>
        )
      }
    >
      <TextField name="title" label="Task" placeholder="Add retries to the API client" autoFocus />
      <div className="grid gap-4 sm:grid-cols-3">
        <SelectField name="status" label="Status" options={TASK_STATUSES} />
        <SelectField name="priority" label="Priority" options={PRIORITY_OPTIONS} />
        <TextField name="due_date" label="Due" type="date" />
      </div>
      <TextAreaField name="description" label="Notes" placeholder="Optional" />
    </FormDialog>
  );
}
