"use client";

import { RotateCw, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

type ErrorStateProps = { title?: string; description?: string; onRetry: () => void };

export function ErrorState({
  title = "This page didn't load",
  description = "Something went wrong on our side. Try again, and if it keeps happening, restart the app.",
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-14 text-center"
    >
      <TriangleAlert aria-hidden className="mb-4 size-6 text-destructive" />
      <h2 className="text-base font-medium">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-pretty text-muted-foreground">{description}</p>
      <Button variant="outline" className="mt-5" onClick={onRetry}>
        <RotateCw aria-hidden />
        Try again
      </Button>
    </div>
  );
}
