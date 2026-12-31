"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { useElapsed, useTimer } from "@/hooks/use-study";
import { formatClock } from "@/lib/duration";
import { cn } from "@/lib/utils";
import type { Timer } from "@/types/api";

/** Keeps a running timer visible on every page. */
export function TimerPill() {
  const { data: timer, dataUpdatedAt } = useTimer();
  return timer ? <Pill key={timer.id} timer={timer} receivedAt={dataUpdatedAt} /> : null;
}

function Pill({ timer, receivedAt }: { timer: Timer; receivedAt: number }) {
  const elapsed = useElapsed(timer, receivedAt);
  return (
    <Button asChild variant="outline" className="tabular-nums">
      <Link href="/study-tracker" aria-label={timer.paused ? "Paused timer" : "Running timer"}>
        <span
          aria-hidden
          className={cn("size-2 rounded-full", timer.paused ? "bg-warning" : "bg-success")}
        />
        {formatClock(elapsed)}
      </Link>
    </Button>
  );
}
