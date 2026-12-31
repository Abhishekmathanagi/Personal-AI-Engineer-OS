"use client";

import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormField } from "@/components/shared/form-field";
import { Panel } from "@/components/shared/panel";
import { QueryState } from "@/components/shared/query-state";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useReviews, useSaveReview } from "@/hooks/use-goals";
import { relativeDay, type Day } from "@/lib/dates";
import type { Review } from "@/types/api";

type Answers = Omit<Review, "review_date">;

const QUESTIONS: [keyof Answers, string][] = [
  ["accomplished", "What did you accomplish?"],
  ["missed", "What didn't you finish?"],
  ["blocker", "What was your biggest blocker?"],
  ["learned", "What did you learn?"],
  ["improve", "What will you improve tomorrow?"],
];
const NO_ANSWERS: Answers = { accomplished: "", missed: "", blocker: "", learned: "", improve: "" };

export function DailyReview({ today }: { today: Day }) {
  const query = useReviews();

  return (
    <QueryState query={query} errorTitle="Your reviews didn't load" skeletonClassName="h-96">
      {(reviews) => {
        const past = reviews.filter((review) => review.review_date !== today);
        return (
          <div className="grid content-start gap-6">
            <Panel title="Daily review" description="A few honest lines at the end of the day.">
              <ReviewForm
                key={today}
                today={today}
                review={reviews.find((review) => review.review_date === today)}
              />
            </Panel>
            {past.length > 0 && (
              <Panel title="Past reviews">
                <ul className="divide-y">
                  {past.map((review) => (
                    <PastReview key={review.review_date} review={review} today={today} />
                  ))}
                </ul>
              </Panel>
            )}
          </div>
        );
      }}
    </QueryState>
  );
}

function ReviewForm({ today, review }: { today: Day; review?: Review }) {
  const saveReview = useSaveReview();
  const { register, handleSubmit, reset, formState } = useForm<Answers>({
    defaultValues: review ?? NO_ANSWERS,
  });

  function onSubmit(answers: Answers) {
    saveReview.mutate(
      { ...answers, review_date: today },
      {
        onSuccess: (saved) => {
          reset(saved);
          toast.success("Review saved");
        },
      },
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
      {QUESTIONS.map(([name, question]) => (
        <FormField key={name} id={`review-${name}`} label={question}>
          <Textarea id={`review-${name}`} maxLength={5000} {...register(name)} />
        </FormField>
      ))}
      <Button type="submit" disabled={!formState.isDirty || saveReview.isPending}>
        {saveReview.isPending ? "Saving…" : review ? "Update review" : "Save review"}
      </Button>
    </form>
  );
}

function PastReview({ review, today }: { review: Review; today: Day }) {
  return (
    <li>
      <details className="group py-3">
        <summary className="cursor-pointer rounded text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {relativeDay(review.review_date, today)}
        </summary>
        <dl className="mt-3 grid gap-3 text-sm">
          {QUESTIONS.filter(([name]) => review[name]).map(([name, question]) => (
            <div key={name}>
              <dt className="text-muted-foreground">{question}</dt>
              <dd className="mt-0.5 break-words whitespace-pre-wrap">{review[name]}</dd>
            </div>
          ))}
        </dl>
      </details>
    </li>
  );
}
