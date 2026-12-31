"use client";

import { Check, CircleDashed, Code, Plus } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { ProblemDialog } from "@/components/problems/problem-dialog";
import { WebLink } from "@/components/shared/detail-parts";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Panel } from "@/components/shared/panel";
import { QueryState } from "@/components/shared/query-state";
import { StudyNav } from "@/components/study/study-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { useAddDialog } from "@/hooks/use-add-dialog";
import { useDebounced } from "@/hooks/use-debounced";
import { useProblems, type ProblemFilters } from "@/hooks/use-problems";
import { formatDay } from "@/lib/dates";
import { DIFFICULTIES } from "@/lib/problems";
import type { Problem } from "@/types/api";

const PAGE_SIZE = 20;

export function ProblemsPage() {
  const search = useSearchParams().get("search") ?? ""; // from the global search
  const addDialog = useAddDialog();
  const [editing, setEditing] = useState<{ open: boolean; problem?: Problem }>({ open: false });
  const all = useProblems({ limit: 1 });
  const usedTopics = all.data?.topics ?? [];
  const addButton = (
    <Button onClick={addDialog.show}>
      <Plus aria-hidden />
      Log problem
    </Button>
  );

  return (
    <>
      <PageHeader
        title="DSA Problems"
        description="Log what you tried. Analytics shows which topics need work."
        actions={addButton}
      />
      <StudyNav />
      <QueryState query={all} errorTitle="Your problems didn't load" skeletonClassName="h-96">
        {({ total }) =>
          total > 0 ? (
            <ProblemList
              key={search}
              initialSearch={search}
              onEdit={(problem) => setEditing({ open: true, problem })}
            />
          ) : (
            <EmptyState
              icon={<Code />}
              title="No problems yet"
              description="Log the next problem you try, solved or not."
              action={addButton}
            />
          )
        }
      </QueryState>
      <ProblemDialog open={addDialog.open} onClose={addDialog.close} usedTopics={usedTopics} />
      <ProblemDialog
        open={editing.open}
        problem={editing.problem}
        onClose={() => setEditing({ ...editing, open: false })}
        usedTopics={usedTopics}
      />
    </>
  );
}

type ProblemListProps = { initialSearch: string; onEdit: (problem: Problem) => void };

function ProblemList({ initialSearch, onEdit }: ProblemListProps) {
  const [filters, setFilters] = useState<ProblemFilters>({ search: initialSearch });
  const [page, setPage] = useState(0);
  const settled = useDebounced(filters);
  const query = useProblems({ ...settled, limit: PAGE_SIZE, offset: page * PAGE_SIZE });

  function filterBy(change: ProblemFilters) {
    setFilters({ ...filters, ...change });
    setPage(0);
  }

  return (
    <Panel title="Problem log">
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_10rem_10rem]">
        <Input
          type="search"
          aria-label="Search problems"
          placeholder="Search problems, topics and notes"
          maxLength={100}
          value={filters.search ?? ""}
          onChange={(event) => filterBy({ search: event.target.value })}
        />
        <NativeSelect
          aria-label="Filter by difficulty"
          value={filters.difficulty ?? ""}
          onChange={(event) => filterBy({ difficulty: event.target.value })}
        >
          <option value="">Any difficulty</option>
          {Object.entries(DIFFICULTIES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Filter by result"
          value={filters.solved ?? ""}
          onChange={(event) => filterBy({ solved: event.target.value })}
        >
          <option value="">Any result</option>
          <option value="true">Solved</option>
          <option value="false">Not solved</option>
        </NativeSelect>
      </div>
      <QueryState query={query} errorTitle="Your problems didn't load" skeletonClassName="h-64">
        {({ items, total, solved }) =>
          total > 0 ? (
            <>
              <ul className="divide-y border-t">
                {items.map((problem) => (
                  <ProblemRow key={problem.id} problem={problem} onEdit={onEdit} />
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-sm text-muted-foreground">
                <p>
                  {solved} of {total} solved
                </p>
                {total > PAGE_SIZE && (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page === 0}
                      onClick={() => setPage(page - 1)}
                    >
                      Previous
                    </Button>
                    <span className="tabular-nums">
                      Page {page + 1} of {Math.ceil(total / PAGE_SIZE)}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={(page + 1) * PAGE_SIZE >= total}
                      onClick={() => setPage(page + 1)}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No problems match these filters.
            </p>
          )
        }
      </QueryState>
    </Panel>
  );
}

function ProblemRow({ problem, onEdit }: { problem: Problem; onEdit: (item: Problem) => void }) {
  const { title, url, topic, difficulty, attempts, solved, minutes, practiced_on } = problem;
  return (
    <li className="flex items-start gap-3 py-3 text-sm">
      {solved ? (
        <Check aria-label="Solved" className="mt-0.5 size-4 shrink-0 text-success" />
      ) : (
        <CircleDashed
          aria-label="Not solved"
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
        />
      )}
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => onEdit(problem)}
          className="rounded text-left font-medium break-words outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          {title}
        </button>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {topic}, {formatDay(practiced_on)}, {attempts} {attempts === 1 ? "attempt" : "attempts"}
          {minutes && `, ${minutes} min`}
        </p>
      </div>
      {url && <WebLink href={url}>Open</WebLink>}
      <Badge variant="secondary">{DIFFICULTIES[difficulty]}</Badge>
    </li>
  );
}
