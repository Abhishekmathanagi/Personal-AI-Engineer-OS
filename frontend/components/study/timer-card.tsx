"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pause, Play, Square, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";

import { SessionDialog, type SessionDialogMode } from "@/components/study/session-dialog";
import { SubjectFields, subjectFields, type SubjectValues } from "@/components/study/session-fields";
import { ConfirmButton } from "@/components/shared/confirm-button";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  useCancelTimer,
  useElapsed,
  usePauseTimer,
  useSaveTimerNotes,
  useStartTimer,
} from "@/hooks/use-study";
import { formatClock } from "@/lib/duration";
import { SESSION_TYPES } from "@/lib/study";
import { cn } from "@/lib/utils";
import type { Subject, Timer } from "@/types/api";

type TimerCardProps = { timer: Timer | null; receivedAt: number; subjects: Subject[] };

export function TimerCard({ timer, receivedAt, subjects }: TimerCardProps) {
  return (
    <section
      aria-label="Study timer"
      className="relative overflow-hidden rounded-2xl border bg-card p-6"
    >
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute -top-32 -right-16 size-80 rounded-full bg-primary/20 opacity-0 blur-3xl transition-opacity duration-500",
          timer && !timer.paused && "opacity-100",
        )}
      />
      <div className="relative">
        {timer ? (
          <RunningTimer key={timer.id} timer={timer} receivedAt={receivedAt} subjects={subjects} />
        ) : (
          <StartForm subjects={subjects} />
        )}
      </div>
    </section>
  );
}

const startSchema = z.object(subjectFields);

function StartForm({ subjects }: { subjects: Subject[] }) {
  const startTimer = useStartTimer();
  const form = useForm<SubjectValues>({
    resolver: zodResolver(startSchema),
    defaultValues: { subject_id: "", topic_id: "", session_type: "learning" },
  });

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit((values) =>
          startTimer.mutate({ ...values, topic_id: values.topic_id || null }),
        )}
      >
        <h2 className="text-base font-medium">What are you studying?</h2>
        <div className="mt-4 grid items-start gap-4 sm:grid-cols-[1fr_1fr_1fr_auto]">
          <SubjectFields subjects={subjects} />
          <Button type="submit" className="sm:mt-[1.375rem]" disabled={startTimer.isPending}>
            <Play aria-hidden />
            Start timer
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}

type RunningTimerProps = { timer: Timer; receivedAt: number; subjects: Subject[] };

function RunningTimer({ timer, receivedAt, subjects }: RunningTimerProps) {
  const elapsed = useElapsed(timer, receivedAt);
  const pauseTimer = usePauseTimer();
  const cancelTimer = useCancelTimer();
  const [dialog, setDialog] = useState<SessionDialogMode | null>(null);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <span
            aria-hidden
            className={cn("size-2 rounded-full", timer.paused ? "bg-warning" : "bg-success")}
          />
          {timer.paused ? "Paused" : "Studying"}
        </p>
        <p role="timer" className="mt-2 text-5xl font-semibold tracking-tight tabular-nums">
          {formatClock(elapsed)}
        </p>
        <p className="mt-2 text-sm">
          {timer.subject.name}
          {timer.topic && `: ${timer.topic.name}`}
          <span className="text-muted-foreground"> · {SESSION_TYPES[timer.session_type]}</span>
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button
            onClick={() =>
              setDialog({ kind: "finish", session: timer, elapsedSeconds: elapsed })
            }
          >
            <Square aria-hidden />
            Finish
          </Button>
          <Button
            variant="outline"
            disabled={pauseTimer.isPending}
            onClick={() => pauseTimer.mutate(timer.paused ? "resume" : "pause")}
          >
            {timer.paused ? <Play aria-hidden /> : <Pause aria-hidden />}
            {timer.paused ? "Resume" : "Pause"}
          </Button>
          <ConfirmButton
            title="Discard this session?"
            description="The time and notes won't be saved."
            confirmLabel="Discard session"
            onConfirm={() => cancelTimer.mutate()}
          >
            <Button variant="ghost" className="text-muted-foreground">
              <X aria-hidden />
              Discard
            </Button>
          </ConfirmButton>
        </div>
      </div>
      <TimerNotes timer={timer} />
      <SessionDialog mode={dialog} subjects={subjects} onClose={() => setDialog(null)} />
    </div>
  );
}

const SAVE_DELAY_MS = 800;

function TimerNotes({ timer }: { timer: Timer }) {
  const [notes, setNotes] = useState(timer.learned);
  const { mutate, isPending, isSuccess } = useSaveTimerNotes();
  const timeout = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timeout.current), []);

  function save(learned: string) {
    clearTimeout(timeout.current);
    if (learned.trim() !== timer.learned) mutate({ id: timer.id, learned: learned.trim() });
  }

  return (
    <div className="grid content-start gap-2">
      <div className="flex justify-between">
        <Label htmlFor="timer-notes">Notes</Label>
        <span role="status" className="text-xs text-muted-foreground">
          {isPending ? "Saving…" : isSuccess && notes.trim() === timer.learned && "Saved"}
        </span>
      </div>
      <Textarea
        id="timer-notes"
        className="min-h-32"
        maxLength={5000}
        placeholder="What are you learning? Saved as you type."
        value={notes}
        onChange={(event) => {
          const { value } = event.target;
          setNotes(value);
          clearTimeout(timeout.current);
          timeout.current = setTimeout(() => save(value), SAVE_DELAY_MS);
        }}
        onBlur={() => save(notes)}
      />
    </div>
  );
}
