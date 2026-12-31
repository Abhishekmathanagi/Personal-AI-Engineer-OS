"use client";

import { useId } from "react";
import { useFormContext, type FieldValues } from "react-hook-form";

import { FormField } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

type FieldProps = { name: string; label: string; className?: string };

/** Connects one input to the form around it. Every input gets its own unique id. */
function useField(name: string) {
  const id = useId();
  const { register, formState } = useFormContext<FieldValues>();
  const message = formState.errors[name]?.message;
  const error = typeof message === "string" ? message : undefined;
  return { id, error, input: { id, "aria-invalid": Boolean(error), ...register(name) } };
}

type InputProps = Omit<React.ComponentProps<typeof Input>, "name" | "className">;

export function TextField({ name, label, className, ...props }: FieldProps & InputProps) {
  const { id, error, input } = useField(name);
  return (
    <FormField id={id} label={label} error={error} className={className}>
      <Input {...props} {...input} />
    </FormField>
  );
}

export function TextAreaField({
  name,
  label,
  className,
  placeholder,
}: FieldProps & { placeholder?: string }) {
  const { id, error, input } = useField(name);
  return (
    <FormField id={id} label={label} error={error} className={className}>
      <Textarea placeholder={placeholder} {...input} />
    </FormField>
  );
}

type SelectFieldProps = FieldProps & {
  /** Labels by value, or pairs when the order matters. */
  options: Record<string, string> | [string, string][];
  /** Adds an empty first choice. */
  emptyLabel?: string;
};

export function SelectField({ name, label, className, options, emptyLabel }: SelectFieldProps) {
  const { id, error, input } = useField(name);
  const pairs = Array.isArray(options) ? options : Object.entries(options);
  return (
    <FormField id={id} label={label} error={error} className={className}>
      <NativeSelect {...input}>
        {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
        {pairs.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </NativeSelect>
    </FormField>
  );
}
