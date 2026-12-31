"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm, type DefaultValues, type FieldValues } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type FormProps<Input extends FieldValues, Output> = {
  schema: z.ZodType<Output, Input>;
  defaultValues: DefaultValues<Input>;
  /** Sends the data. If it fails, the message shows and the form stays open. */
  onSubmit: (values: Output) => Promise<unknown>;
  onClose: () => void;
  submitLabel: string;
  successMessage: string;
  /** Extra buttons on the left, such as Delete. */
  extraActions?: React.ReactNode;
  /** The fields. */
  children: React.ReactNode;
};

type FormDialogProps<Input extends FieldValues, Output> = FormProps<Input, Output> & {
  open: boolean;
  title: string;
  description: string;
};

/** A pop-up form. It starts fresh from the default values every time it opens. */
export function FormDialog<Input extends FieldValues, Output>({
  open,
  title,
  description,
  ...form
}: FormDialogProps<Input, Output>) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && form.onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <FormBody {...form} />
      </DialogContent>
    </Dialog>
  );
}

function FormBody<Input extends FieldValues, Output>({
  schema,
  defaultValues,
  onSubmit,
  onClose,
  submitLabel,
  successMessage,
  extraActions,
  children,
}: FormProps<Input, Output>) {
  const form = useForm<Input, unknown, Output>({ resolver: zodResolver(schema), defaultValues });
  const { isSubmitting } = form.formState;

  async function submit(values: Output) {
    try {
      await onSubmit(values);
    } catch {
      return; // the query client has already shown the message
    }
    toast.success(successMessage);
    onClose();
  }

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={form.handleSubmit(submit)} className="grid gap-4">
        {children}
        <div className="flex flex-wrap justify-end gap-2">
          {extraActions && <div className="mr-auto">{extraActions}</div>}
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : submitLabel}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
