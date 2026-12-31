"use client";

import { Plus } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { MonthCalendar } from "@/components/shared/month-calendar";
import { Panel } from "@/components/shared/panel";
import { QueryState } from "@/components/shared/query-state";
import { SessionDialog, type SessionDialogMode } from "@/components/study/session-dialog";
import { SessionTable } from "@/components/study/session-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDebounced } from "@/hooks/use-debounced";
import { useSessions, useStudySummary, type SessionFilters } from "@/hooks/use-study";
import { monthGrid, monthOf, relativeDay, type Day } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import type { Session, Subject } from "@/types/api";

const PAGE_SIZE = 10;
type OnEdit = (session: Session) => void;

export function StudyHistory({ subjects, today }: { subjects: Subject[]; today: Day }) {
  const [dialog, setDialog] = useState<SessionDialogMode | null>(null);
  const linkedSearch = useSearchParams().get("search") ?? ""; // from the global search
  const onEdit: OnEdit = (session) => setDialog({ kind: "edit", session });

  return (
    <Panel
      title="History"
      actions={
        <Button variant="outline" onClick={() => setDialog({ kind: "add" })}>
          <Plus aria-hidden />
          Add session
        </Button>
      }
    >
      <Tabs defaultValue="table" className="gap-4">
        <TabsList aria-label="History view">
          <TabsTrigger value="table" className="px-3">
            List
          </TabsTrigger>
          <TabsTrigger value="calendar" className="px-3">
            Calendar
          </TabsTrigger>
        </TabsList>
        <TabsContent value="table">
          <HistoryList
            key={linkedSearch}
            initialSearch={linkedSearch}
            subjects={subjects}
            onEdit={onEdit}
          />
        </TabsContent>
        <TabsContent value="calendar">
          <HistoryCalendar today={today} onEdit={onEdit} />
        </TabsContent>
      </Tabs>
      <SessionDialog mode={dialog} subjects={subjects} onClose={() => setDialog(null)} />
    </Panel>
  );
}

type HistoryListProps = { initialSearch: string; subjects: Subject[]; onEdit: OnEdit };

function HistoryList({ initialSearch, subjects, onEdit }: HistoryListProps) {
  const [filters, setFilters] = useState<SessionFilters>({ search: initialSearch });
  const [page, setPage] = useState(0);
  const settled = useDebounced(filters);
  const query = useSessions({ ...settled, limit: PAGE_SIZE, offset: page * PAGE_SIZE });
  const filtered = Object.values(filters).some(Boolean);

  function filterBy(change: SessionFilters) {
    setFilters({ ...filters, ...change });
    setPage(0);
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          type="search"
          aria-label="Search sessions"
          placeholder="Search notes and topics"
          maxLength={100}
          value={filters.search ?? ""}
          onChange={(event) => filterBy({ search: event.target.value })}
        />
        <NativeSelect
          aria-label="Filter by subject"
          value={filters.subject_id ?? ""}
          onChange={(event) => filterBy({ subject_id: event.target.value })}
        >
          <option value="">All subjects</option>
          {subjects.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </NativeSelect>
        <Input
          type="date"
          aria-label="From date"
          max={filters.end}
          value={filters.start ?? ""}
          onChange={(event) => filterBy({ start: event.target.value })}
        />
        <Input
          type="date"
          aria-label="To date"
          min={filters.start}
          value={filters.end ?? ""}
          onChange={(event) => filterBy({ end: event.target.value })}
        />
      </div>
      <QueryState query={query} errorTitle="Your history didn't load" skeletonClassName="h-64">
        {({ items, total, total_seconds }) =>
          total === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              {filtered
                ? "No sessions match these filters."
                : "No sessions yet. Start the timer above, or add one by hand."}
            </p>
          ) : (
            <>
              <SessionTable sessions={items} onEdit={onEdit} />
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
                <p>
                  {total} {total === 1 ? "session" : "sessions"}, {formatDuration(total_seconds)}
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
          )
        }
      </QueryState>
    </div>
  );
}

function HistoryCalendar({ today, onEdit }: { today: Day; onEdit: OnEdit }) {
  const [month, setMonth] = useState(monthOf(today));
  const [selected, setSelected] = useState(today);
  const grid = monthGrid(month);
  const summary = useStudySummary({ days: grid.length, end: grid.at(-1) });
  const sessions = useSessions({ start: selected, end: selected, limit: 50 });

  return (
    <QueryState query={summary} errorTitle="Your calendar didn't load" skeletonClassName="h-96">
      {({ days }) => (
        <div className="grid gap-5">
          <MonthCalendar
            month={month}
            onMonthChange={setMonth}
            today={today}
            selected={selected}
            onSelect={setSelected}
            dayNote={(day) => {
              const seconds = days
                .filter(({ date }) => date === day)
                .reduce((sum, item) => sum + item.seconds, 0);
              return seconds > 0 ? formatDuration(seconds) : null;
            }}
          />
          <div>
            <h3 className="mb-2 text-sm font-medium">{relativeDay(selected, today)}</h3>
            <QueryState
              query={sessions}
              errorTitle="That day didn't load"
              skeletonClassName="h-24"
            >
              {({ items }) =>
                items.length > 0 ? (
                  <SessionTable sessions={items} onEdit={onEdit} />
                ) : (
                  <p className="text-sm text-muted-foreground">No sessions on this day.</p>
                )
              }
            </QueryState>
          </div>
        </div>
      )}
    </QueryState>
  );
}
