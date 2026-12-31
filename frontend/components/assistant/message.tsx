"use client";

import { Database, LoaderCircle } from "lucide-react";

import { Markdown } from "@/components/assistant/markdown";
import { SuggestionCard } from "@/components/assistant/suggestion-card";
import type { Pending } from "@/hooks/use-assistant";
import { SOURCES } from "@/lib/assistant";
import type { ChatMessage, Source } from "@/types/api";

export function Question({ text }: { text: string }) {
  return (
    <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-primary/15 px-4 py-2.5 text-sm break-words whitespace-pre-wrap">
      <span className="sr-only">You: </span>
      {text}
    </div>
  );
}

export function Answer({ message }: { message: ChatMessage }) {
  return (
    <article aria-label="Answer" className="grid min-w-0 gap-4">
      <Sources sources={message.sources} />
      <Markdown text={message.content} />
      {message.suggestions.length > 0 && (
        <ul aria-label="Suggestions" className="grid gap-3">
          {message.suggestions.map((suggestion) => (
            <SuggestionCard key={suggestion.id} suggestion={suggestion} />
          ))}
        </ul>
      )}
    </article>
  );
}

export function PendingAnswer({ pending: { reading, text } }: { pending: Pending }) {
  const last = reading.at(-1);
  return (
    <div className="grid min-w-0 gap-4">
      {text ? (
        <>
          <Sources sources={reading} />
          <Markdown text={text} />
        </>
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
          {last ? `Reading: ${SOURCES[last]}` : "Thinking…"}
        </p>
      )}
    </div>
  );
}

/** Comes from the tools that ran, not from the model, so it can't be made up. */
function Sources({ sources }: { sources: Source[] }) {
  return (
    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
      <Database aria-hidden className="size-3.5" />
      {sources.length > 0
        ? `Read: ${sources.map((source) => SOURCES[source]).join(", ")}`
        : "Answered without reading your data"}
    </p>
  );
}
