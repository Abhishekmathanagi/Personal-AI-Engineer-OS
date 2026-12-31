import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";

import { useApiQuery } from "@/hooks/use-api-query";
import { useDataMutation } from "@/hooks/use-data-mutation";
import { ApiError, api, request } from "@/lib/api/client";
import { readLines } from "@/lib/api/stream";
import { signOut } from "@/lib/auth";
import {
  assistantStatusSchema,
  chatEventSchema,
  conversationDetailSchema,
  conversationSchema,
  suggestionSchema,
  type Source,
} from "@/types/api";

const BASE = "/assistant/conversations";
const chatQuery = (id: string) => ({
  queryKey: ["assistant", "chat", id],
  queryFn: () => api(`${BASE}/${id}`, conversationDetailSchema),
});

export const useAssistantStatus = () =>
  useApiQuery({
    queryKey: ["assistant", "status"],
    queryFn: () => api("/assistant", assistantStatusSchema),
  });

export const useConversations = () =>
  useApiQuery({
    queryKey: ["assistant", "chats"],
    queryFn: () => api(BASE, z.array(conversationSchema)),
  });

export const useConversation = (id: string | null) =>
  useApiQuery({ ...chatQuery(id ?? ""), enabled: id !== null });

export const useRenameConversation = () =>
  useDataMutation(({ id, title }: { id: string; title: string }) =>
    api(`${BASE}/${id}`, conversationSchema, { method: "PATCH", body: { title } }),
  );

export const useDeleteConversation = () =>
  useDataMutation((id: string) => api(`${BASE}/${id}`, z.undefined(), { method: "DELETE" }));

/** Until someone accepts, a suggestion is only text. */
export const useAnswerSuggestion = () =>
  useDataMutation(({ id, answer }: { id: string; answer: "accept" | "dismiss" }) =>
    api(`/assistant/suggestions/${id}/${answer}`, suggestionSchema, { method: "POST" }),
  );

/** The question that is being answered right now. */
export type Pending = { question: string; reading: Source[]; text: string };

type AskOptions = {
  onSaved: (conversationId: string) => void;
  /** Nothing was saved. There is no message when the person stopped it themselves. */
  onFailed: (question: string, message?: string) => void;
};

export function useAsk({ onSaved, onFailed }: AskOptions) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<Pending | null>(null);
  const running = useRef<AbortController>(null);
  useEffect(() => () => running.current?.abort(), []);

  async function readAnswer(question: string, chat: string | null, signal: AbortSignal) {
    const response = await request("/assistant/chat", {
      method: "POST",
      body: { message: question, conversation_id: chat },
      signal,
    });
    if (response.body) {
      for await (const line of readLines(response.body)) {
        const event = chatEventSchema.parse(JSON.parse(line));
        switch (event.type) {
          case "reading":
            // Text before this was only the model thinking aloud. The answer comes later.
            setPending((now) => now && { ...now, reading: [...now.reading, event.source], text: "" });
            break;
          case "text":
            setPending((now) => now && { ...now, text: now.text + event.text });
            break;
          case "done":
            return event.conversation_id;
          case "error":
            throw new ApiError(event.detail, 0);
        }
      }
    }
    throw new ApiError("The answer was interrupted. Try again.", 0);
  }

  async function ask(question: string, chat: string | null) {
    const controller = new AbortController();
    running.current = controller;
    setPending({ question, reading: [], text: "" });
    try {
      const id = await readAnswer(question, chat, controller.signal);
      // Loads the saved version first, so the answer doesn't blink.
      await queryClient.fetchQuery({ ...chatQuery(id), staleTime: 0 });
      if (!controller.signal.aborted) onSaved(id);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return void signOut("expired");
      if (controller.signal.aborted) onFailed(question);
      else if (error instanceof ApiError) onFailed(question, error.message);
      else onFailed(question, "The answer was interrupted. Try again.");
    } finally {
      setPending(null);
      void queryClient.invalidateQueries({ queryKey: ["assistant"] });
    }
  }

  return { pending, ask, stop: () => running.current?.abort() };
}
