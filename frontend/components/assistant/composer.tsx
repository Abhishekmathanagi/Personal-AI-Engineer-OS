"use client";

import { ArrowUp, Square } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MAX_QUESTION } from "@/lib/assistant";

type ComposerProps = {
  value: string;
  onChange: (value: string) => void;
  onSend: (question: string) => void;
  onStop: () => void;
  answering: boolean;
  questionsLeft: number;
};

const FEW = 5;

export function Composer({
  value,
  onChange,
  onSend,
  onStop,
  answering,
  questionsLeft,
}: ComposerProps) {
  const question = value.trim();
  const canSend = question !== "" && !answering && questionsLeft > 0;

  return (
    <form
      className="border-t p-3 sm:px-6 sm:py-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSend) onSend(question);
      }}
    >
      <div className="mx-auto max-w-3xl">
        <div className="flex items-end gap-2">
          <Textarea
            aria-label="Your question"
            aria-describedby="composer-note"
            placeholder="Ask a question"
            className="max-h-40 min-h-10 resize-none"
            rows={1}
            maxLength={MAX_QUESTION}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              // Enter also confirms a word in Japanese and Chinese keyboards, so that is left alone.
              if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
              event.preventDefault();
              if (canSend) onSend(question);
            }}
          />
          {/* The keys keep these two apart. Otherwise Stop turns into Send during the click. */}
          {answering ? (
            <Button
              key="stop"
              type="button"
              variant="outline"
              size="icon"
              className="size-10"
              aria-label="Stop"
              onClick={onStop}
            >
              <Square aria-hidden className="fill-current" />
            </Button>
          ) : (
            <Button
              key="send"
              type="submit"
              size="icon"
              className="size-10"
              aria-label="Send"
              disabled={!canSend}
            >
              <ArrowUp aria-hidden />
            </Button>
          )}
        </div>
        <p id="composer-note" className="mt-2 text-xs text-pretty text-muted-foreground">
          {questionsLeft === 0
            ? "You've reached the question limit. Try again in a while."
            : `Your question and the data it needs are sent to OpenAI. Answers can be wrong.${
                questionsLeft <= FEW ? ` Questions left: ${questionsLeft}.` : ""
              }`}
        </p>
      </div>
    </form>
  );
}
