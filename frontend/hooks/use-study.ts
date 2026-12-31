import { keepPreviousData, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { z } from "zod";

import { useApiQuery } from "@/hooks/use-api-query";
import { useDataMutation } from "@/hooks/use-data-mutation";
import { api, withQuery } from "@/lib/api/client";
import type { Day } from "@/lib/dates";
import {
  sessionPageSchema,
  sessionSchema,
  studySummarySchema,
  timerSchema,
  type SessionType,
  type Timer,
} from "@/types/api";

const TIMER_KEY = ["timer"];

export type Reflection = { learned: string; output: string; understanding: number | null };
export type TimerStart = {
  subject_id: string;
  topic_id: string | null;
  session_type: SessionType;
};
export type SessionInput = TimerStart &
  Reflection & { started_at: string; duration_minutes: number };

// --- Timer ---

export function useTimer() {
  return useApiQuery({
    queryKey: TIMER_KEY,
    queryFn: () => api("/study/timer", timerSchema.nullable()),
  });
}

/** Seconds on the clock: what the server counted, plus the time since it answered. */
export function useElapsed(timer: Timer, receivedAt: number): number {
  const [now, setNow] = useState(receivedAt);
  useEffect(() => {
    if (timer.paused) return;
    const interval = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(interval);
  }, [timer.paused]);
  const since = timer.paused ? 0 : Math.max(0, now - receivedAt);
  return timer.elapsed_seconds + Math.floor(since / 1000);
}

export const useStartTimer = () =>
  useDataMutation((body: TimerStart) => api("/study/timer", timerSchema, { method: "POST", body }));

export const usePauseTimer = () =>
  useDataMutation((action: "pause" | "resume") =>
    api(`/study/timer/${action}`, timerSchema, { method: "POST" }),
  );

export const useFinishTimer = () =>
  useDataMutation((body: Reflection & { duration_minutes?: number }) =>
    api("/study/timer/finish", sessionSchema, { method: "POST", body }),
  );

export const useCancelTimer = () =>
  useDataMutation<void, undefined>(() => api("/study/timer", z.undefined(), { method: "DELETE" }));

/** Saves notes while the timer runs, so closing the page doesn't lose them. */
export function useSaveTimerNotes() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, learned }: { id: string; learned: string }) =>
      api(`/study/sessions/${id}`, sessionSchema, { method: "PATCH", body: { learned } }),
    onMutate: ({ id, learned }) =>
      queryClient.setQueryData<Timer | null>(TIMER_KEY, (timer) =>
        timer?.id === id ? { ...timer, learned } : timer,
      ),
  });
}

// --- History ---

export type SessionFilters = {
  search?: string;
  subject_id?: string;
  start?: Day;
  end?: Day;
  limit?: number;
  offset?: number;
};

export function useSessions(filters: SessionFilters) {
  return useApiQuery({
    queryKey: ["sessions", filters],
    queryFn: () => api(withQuery("/study/sessions", filters), sessionPageSchema),
    placeholderData: keepPreviousData,
  });
}

export function useStudySummary(filters: { days: number; end?: Day }) {
  return useApiQuery({
    queryKey: ["study-summary", filters],
    queryFn: () => api(withQuery("/study/summary", filters), studySummarySchema),
    placeholderData: keepPreviousData,
  });
}

export const useCreateSession = () =>
  useDataMutation((body: SessionInput) =>
    api("/study/sessions", sessionSchema, { method: "POST", body }),
  );

export const useUpdateSession = () =>
  useDataMutation(({ id, ...body }: Partial<SessionInput> & { id: string }) =>
    api(`/study/sessions/${id}`, sessionSchema, { method: "PATCH", body }),
  );

export const useDeleteSession = () =>
  useDataMutation((id: string) =>
    api(`/study/sessions/${id}`, z.undefined(), { method: "DELETE" }),
  );
