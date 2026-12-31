"use client";

import { Sparkles, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Composer } from "@/components/assistant/composer";
import { Answer, PendingAnswer, Question } from "@/components/assistant/message";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useAsk, useConversation } from "@/hooks/use-assistant";
import { STARTER_QUESTIONS } from "@/lib/assistant";

type ChatProps = {
  chatId: string | null;
  questionsLeft: number;
  onSaved: (chatId: string) => void;
};

const NEAR_THE_END = 80;

export function Chat({ chatId: openedId, questionsLeft, onSaved }: ChatProps) {
  // A new chat gets its ID with the first answer, a moment before the address changes.
  const [savedId, setSavedId] = useState<string | null>(null);
  const chatId = openedId ?? savedId;
  const chat = useConversation(chatId);
  const [draft, setDraft] = useState("");
  const [problem, setProblem] = useState<string>();
  const { pending, ask, stop } = useAsk({
    onSaved: (id) => {
      setSavedId(id);
      onSaved(id);
    },
    onFailed: (question, message) => {
      setDraft((typed) => typed || question); // so nobody has to type it again
      setProblem(message);
    },
  });

  const scroller = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const messages = chat.data?.messages ?? [];
  const lastId = messages.at(-1)?.id;

  // Follows the answer, unless the person scrolled up to read something.
  useEffect(() => {
    const box = scroller.current;
    if (box && (pending || lastId) && following.current) box.scrollTop = box.scrollHeight;
  }, [pending, lastId]);

  function send(question: string) {
    setDraft("");
    setProblem(undefined);
    following.current = true;
    void ask(question, chatId);
  }

  const empty = chatId === null && !pending;

  return (
    <section aria-label="Chat" className="flex min-h-0 min-w-0 flex-col rounded-xl border bg-card">
      <div
        ref={scroller}
        role="log"
        aria-busy={pending !== null}
        tabIndex={0}
        onScroll={({ currentTarget: box }) => {
          following.current = box.scrollHeight - box.scrollTop - box.clientHeight < NEAR_THE_END;
        }}
        className="min-h-0 flex-1 overflow-y-auto rounded-t-xl px-4 py-6 outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-6"
      >
        <div className="mx-auto grid max-w-3xl gap-6">
          {empty && <Welcome disabled={questionsLeft === 0} onPick={send} />}
          {chatId && !chat.data && !chat.error && <Skeleton className="h-40 rounded-xl" />}
          {chatId && !chat.data && chat.error && (
            <ErrorState
              title="This chat didn't load"
              description={chat.error.message}
              onRetry={() => void chat.refetch()}
            />
          )}
          {messages.map((message) =>
            message.role === "user" ? (
              <Question key={message.id} text={message.content} />
            ) : (
              <Answer key={message.id} message={message} />
            ),
          )}
          {pending && (
            <>
              <Question text={pending.question} />
              <PendingAnswer pending={pending} />
            </>
          )}
        </div>
      </div>
      {problem && (
        <p
          role="alert"
          className="mx-4 mb-3 flex gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm sm:mx-6"
        >
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
          {problem}
        </p>
      )}
      <Composer
        value={draft}
        onChange={setDraft}
        onSend={send}
        onStop={stop}
        answering={pending !== null}
        questionsLeft={questionsLeft}
      />
    </section>
  );
}

type WelcomeProps = { disabled: boolean; onPick: (question: string) => void };

function Welcome({ disabled, onPick }: WelcomeProps) {
  return (
    <div className="py-4 text-center sm:py-10">
      <span
        aria-hidden
        className="mx-auto mb-4 grid size-12 place-items-center rounded-xl border border-primary/25 bg-primary/10 text-brand"
      >
        <Sparkles className="size-5" />
      </span>
      <h2 className="text-base font-medium">Ask about your own progress</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-pretty text-muted-foreground">
        It reads what you tracked, and shows what it read. It can suggest goals and projects, but
        only you can add them.
      </p>
      <ul className="mx-auto mt-6 grid max-w-xl gap-2 text-left">
        {STARTER_QUESTIONS.map((question) => (
          <li key={question}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPick(question)}
              className="w-full rounded-lg border px-4 py-2.5 text-left text-sm transition-colors outline-none hover:border-primary/40 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
            >
              {question}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
