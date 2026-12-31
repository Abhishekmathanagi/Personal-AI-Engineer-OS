"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type NameFormProps = {
  /** Read out by screen readers, for example "New topic in DSA". */
  label: string;
  placeholder: string;
  pending: boolean;
  onAdd: (name: string, onAdded: () => void) => void;
};

/** A small "type a name, press Add" form. Clears only after the name is saved. */
export function NameForm({ label, placeholder, pending, onAdd }: NameFormProps) {
  const [name, setName] = useState("");
  const trimmed = name.trim();

  return (
    <form
      className="flex max-w-xs gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (trimmed && !pending) onAdd(trimmed, () => setName(""));
      }}
    >
      <Input
        aria-label={label}
        placeholder={placeholder}
        maxLength={80}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <Button type="submit" variant="outline" disabled={!trimmed || pending}>
        <Plus aria-hidden />
        Add
      </Button>
    </form>
  );
}
