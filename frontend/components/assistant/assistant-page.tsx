"use client";

import { History, KeyRound, SquarePen } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { Chat } from "@/components/assistant/chat";
import { ConversationList } from "@/components/assistant/conversation-list";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { QueryState } from "@/components/shared/query-state";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useAssistantStatus } from "@/hooks/use-assistant";
import { getNavItem } from "@/lib/navigation";

const PATH = "/assistant";

export function AssistantPage() {
  const { title, description } = getNavItem(PATH);
  const router = useRouter();
  const chatId = useSearchParams().get("chat");
  const status = useAssistantStatus();
  const [historyOpen, setHistoryOpen] = useState(false);
  // A new key gives an empty chat. Saving the first answer changes the address, but not the key.
  const [chatKey, setChatKey] = useState(0);

  function open(id: string | null) {
    setHistoryOpen(false);
    setChatKey((key) => key + 1);
    router.replace(id ? `${PATH}?chat=${id}` : PATH);
  }

  const list = <ConversationList current={chatId} onOpen={open} />;

  return (
    <div className="flex h-[calc(100dvh-6.5rem)] min-h-96 flex-col lg:h-[calc(100dvh-7.5rem)]">
      <PageHeader
        title={title}
        description={description}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" className="lg:hidden" onClick={() => setHistoryOpen(true)}>
              <History aria-hidden />
              Chats
            </Button>
            <Button variant="outline" onClick={() => open(null)}>
              <SquarePen aria-hidden />
              New chat
            </Button>
          </div>
        }
      />
      <QueryState query={status} errorTitle="The assistant didn't load" skeletonClassName="flex-1">
        {(data) => (
          <div className="grid min-h-0 flex-1 gap-6 lg:grid-cols-[14rem_1fr]">
            <aside aria-label="Chats" className="hidden min-h-0 overflow-y-auto lg:block">
              {list}
            </aside>
            {data.configured ? (
              <Chat
                key={chatKey}
                chatId={chatId}
                questionsLeft={data.questions_left}
                onSaved={(id) => router.replace(`${PATH}?chat=${id}`)}
              />
            ) : (
              <EmptyState
                icon={<KeyRound />}
                title="The assistant needs an OpenAI key"
                description="Create a key at platform.openai.com, add it to the .env file as OPENAI_API_KEY, and restart the app. OpenAI charges a small amount for each question."
              />
            )}
          </div>
        )}
      </QueryState>
      <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
        <SheetContent side="left" className="overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Chats</SheetTitle>
            <SheetDescription className="sr-only">Open an earlier chat.</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-4">{list}</div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
