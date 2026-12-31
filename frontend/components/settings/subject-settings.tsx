"use client";

import { Trash2, X } from "lucide-react";

import { NameForm } from "@/components/settings/name-form";
import { ErrorState } from "@/components/shared/error-state";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCreateSubject,
  useCreateTopic,
  useDeleteSubject,
  useDeleteTopic,
  useSubjects,
} from "@/hooks/use-subjects";
import type { Subject } from "@/types/api";

export function SubjectSettings() {
  const { data: subjects, error, refetch } = useSubjects();
  const createSubject = useCreateSubject();

  if (!subjects) {
    if (!error) return <Skeleton className="h-80 rounded-xl" />;
    return (
      <ErrorState
        title="Your subjects didn't load"
        description={error.message}
        onRetry={() => void refetch()}
      />
    );
  }
  return (
    <section aria-labelledby="subjects-heading" className="rounded-xl border bg-card p-5">
      <h2 id="subjects-heading" className="text-sm font-medium">
        Learning categories
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        The subjects and topics you&apos;ll choose from when you track study time.
      </p>
      {subjects.length > 0 ? (
        <ul className="mt-2 divide-y">
          {subjects.map((subject) => (
            <SubjectRow key={subject.id} subject={subject} />
          ))}
        </ul>
      ) : (
        <p className="my-6 text-sm text-muted-foreground">No subjects yet. Add your first one.</p>
      )}
      <div className="border-t pt-5">
        <NameForm
          label="New subject"
          placeholder="New subject"
          pending={createSubject.isPending}
          onAdd={(name, onAdded) => createSubject.mutate(name, { onSuccess: onAdded })}
        />
      </div>
    </section>
  );
}

function SubjectRow({ subject }: { subject: Subject }) {
  const createTopic = useCreateTopic(subject.id);
  const deleteTopic = useDeleteTopic();

  return (
    <li aria-label={subject.name} className="py-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="min-w-0 truncate text-sm font-medium">{subject.name}</h3>
        <DeleteSubjectButton subject={subject} />
      </div>
      {subject.topics.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {subject.topics.map((topic) => (
            <li
              key={topic.id}
              className="flex max-w-full items-center gap-1 rounded-md border bg-muted/50 py-1 pr-1 pl-2.5 text-sm"
            >
              <span className="truncate">{topic.name}</span>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Delete topic ${topic.name}`}
                disabled={deleteTopic.isPending}
                onClick={() => deleteTopic.mutate(topic.id)}
                className="text-muted-foreground"
              >
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3">
        <NameForm
          label={`New topic in ${subject.name}`}
          placeholder="New topic"
          pending={createTopic.isPending}
          onAdd={(name, onAdded) => createTopic.mutate(name, { onSuccess: onAdded })}
        />
      </div>
    </li>
  );
}

function DeleteSubjectButton({ subject }: { subject: Subject }) {
  const deleteSubject = useDeleteSubject();

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Delete subject ${subject.name}`}
          disabled={deleteSubject.isPending}
          className="text-muted-foreground"
        >
          <Trash2 aria-hidden />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {subject.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            This also deletes its topics ({subject.topics.length}). You can&apos;t undo it.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => deleteSubject.mutate(subject.id)}
          >
            Delete subject
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
