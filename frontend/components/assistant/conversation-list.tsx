"use client";

import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { z } from "zod";

import { TextField } from "@/components/shared/fields";
import { FormDialog } from "@/components/shared/form-dialog";
import { QueryState } from "@/components/shared/query-state";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useConversations,
  useDeleteConversation,
  useRenameConversation,
} from "@/hooks/use-assistant";
import { requiredText } from "@/lib/forms";
import { cn } from "@/lib/utils";
import type { Conversation } from "@/types/api";

const schema = z.object({ title: requiredText("Give the chat a name.", 80) });

type ConversationListProps = { current: string | null; onOpen: (id: string | null) => void };
type OpenDialog = { action: "rename" | "delete"; chat: Conversation };

export function ConversationList({ current, onOpen }: ConversationListProps) {
  const query = useConversations();
  const rename = useRenameConversation();
  const remove = useDeleteConversation();
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  function deleteChat(chat: Conversation) {
    remove.mutate(chat.id, { onSuccess: () => chat.id === current && onOpen(null) });
  }

  return (
    <>
      <QueryState query={query} errorTitle="Your chats didn't load" skeletonClassName="h-40">
        {(chats) =>
          chats.length === 0 ? (
            <p className="px-2 text-sm text-pretty text-muted-foreground">
              Your chats show up here after the first answer.
            </p>
          ) : (
            <ul className="grid gap-0.5">
              {chats.map((chat) => (
                <li
                  key={chat.id}
                  className={cn(
                    "flex min-w-0 items-center rounded-lg text-sm transition-colors hover:bg-muted",
                    chat.id === current && "bg-muted",
                  )}
                >
                  <button
                    type="button"
                    aria-current={chat.id === current ? "true" : undefined}
                    onClick={() => onOpen(chat.id)}
                    className="min-w-0 flex-1 truncate rounded-lg px-2 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {chat.title}
                  </button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Options for ${chat.title}`}
                        className="text-muted-foreground"
                      >
                        <Ellipsis aria-hidden />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-36">
                      <DropdownMenuItem onSelect={() => setDialog({ action: "rename", chat })}>
                        <Pencil aria-hidden />
                        Rename
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        variant="destructive"
                        onSelect={() => setDialog({ action: "delete", chat })}
                      >
                        <Trash2 aria-hidden />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              ))}
            </ul>
          )
        }
      </QueryState>
      <FormDialog
        open={dialog?.action === "rename"}
        onClose={() => setDialog(null)}
        title="Rename chat"
        description="A short name helps you find it later."
        submitLabel="Save name"
        successMessage="Chat renamed"
        schema={schema}
        defaultValues={{ title: dialog?.chat.title ?? "" }}
        onSubmit={({ title }) => rename.mutateAsync({ id: dialog?.chat.id ?? "", title })}
      >
        <TextField name="title" label="Name" autoFocus />
      </FormDialog>
      <AlertDialog
        open={dialog?.action === "delete"}
        onOpenChange={(open) => !open && setDialog(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this chat?</AlertDialogTitle>
            <AlertDialogDescription>
              The chat will be gone for good. Goals and projects you added from it stay.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => dialog && deleteChat(dialog.chat)}
            >
              Delete chat
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
