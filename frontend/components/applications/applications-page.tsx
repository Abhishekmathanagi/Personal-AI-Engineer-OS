"use client";

import { BriefcaseBusiness, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Agenda } from "@/components/applications/agenda";
import { ApplicationDialog } from "@/components/applications/application-dialog";
import { ApplicationStatsRow, ResumeResults } from "@/components/applications/application-stats";
import { Board } from "@/components/shared/board";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { QueryState } from "@/components/shared/query-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAddDialog } from "@/hooks/use-add-dialog";
import {
  useApplications,
  useApplicationStats,
  useUpdateApplication,
} from "@/hooks/use-applications";
import { useDebounced } from "@/hooks/use-debounced";
import { APPLICATION_STATUSES, WORK_MODES } from "@/lib/applications";
import { formatDay } from "@/lib/dates";
import { getNavItem } from "@/lib/navigation";
import type { Application } from "@/types/api";

export function ApplicationsPage() {
  const { title, description } = getNavItem("/applications");
  const query = useApplicationStats();
  const addDialog = useAddDialog();
  const addButton = (
    <Button onClick={addDialog.show}>
      <Plus aria-hidden />
      Add application
    </Button>
  );

  return (
    <>
      <PageHeader title={title} description={description} actions={addButton} />
      <QueryState
        query={query}
        errorTitle="Your applications didn't load"
        skeletonClassName="h-[36rem]"
      >
        {({ total }) =>
          total > 0 ? (
            <div className="grid gap-6">
              <ApplicationStatsRow />
              <Pipeline />
              <div className="grid items-start gap-6 lg:grid-cols-2">
                <Agenda />
                <ResumeResults />
              </div>
            </div>
          ) : (
            <EmptyState
              icon={<BriefcaseBusiness />}
              title="No applications yet"
              description="Save a job you like, then move it along as you hear back."
              action={addButton}
            />
          )
        }
      </QueryState>
      <ApplicationDialog open={addDialog.open} onClose={addDialog.close} />
    </>
  );
}

type SharedFilters = { search: string; work_mode: string };

function Pipeline() {
  const [filters, setFilters] = useState<SharedFilters>({ search: "", work_mode: "" });
  const settled = useDebounced(filters);

  return (
    <Tabs defaultValue="board" className="min-w-0 gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <TabsList aria-label="View">
          <TabsTrigger value="board" className="px-3">
            Board
          </TabsTrigger>
          <TabsTrigger value="table" className="px-3">
            Table
          </TabsTrigger>
        </TabsList>
        <Input
          type="search"
          aria-label="Search applications"
          placeholder="Search company, role or location"
          maxLength={100}
          className="w-full sm:ml-auto sm:w-72"
          value={filters.search}
          onChange={(event) => setFilters({ ...filters, search: event.target.value })}
        />
        <NativeSelect
          aria-label="Filter by work mode"
          className="w-full sm:w-40"
          value={filters.work_mode}
          onChange={(event) => setFilters({ ...filters, work_mode: event.target.value })}
        >
          <option value="">Any work mode</option>
          {Object.entries(WORK_MODES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </div>
      <TabsContent value="board" className="min-w-0">
        <PipelineBoard filters={settled} />
      </TabsContent>
      <TabsContent value="table">
        {/* A new search starts again from the first page. */}
        <ApplicationTable key={`${settled.search}/${settled.work_mode}`} filters={settled} />
      </TabsContent>
    </Tabs>
  );
}

const BOARD_LIMIT = 200;

function PipelineBoard({ filters }: { filters: SharedFilters }) {
  const query = useApplications({ ...filters, limit: BOARD_LIMIT });
  const updateApplication = useUpdateApplication();

  return (
    <QueryState query={query} errorTitle="Your board didn't load" skeletonClassName="h-72">
      {({ items, total }) => (
        <>
          <h2 className="sr-only">Applications by stage</h2>
          <Board
            label="Application board"
            columns={APPLICATION_STATUSES}
            items={items}
            itemName={({ company }) => company}
            onMove={({ id }, status) => updateApplication.mutateAsync({ id, status })}
            renderCard={(application) => <ApplicationCard application={application} />}
          />
          {total > BOARD_LIMIT && (
            <p className="mt-2 text-xs text-muted-foreground">
              Showing the {BOARD_LIMIT} most recently changed. The table has all {total}.
            </p>
          )}
        </>
      )}
    </QueryState>
  );
}

function ApplicationCard({ application }: { application: Application }) {
  const { id, company, role, location, work_mode, applied_on } = application;
  const place = [location, work_mode && WORK_MODES[work_mode]].filter(Boolean).join(", ");
  return (
    <>
      <Link
        href={`/applications/${id}`}
        draggable={false} // the browser's own link dragging would get in the way
        className="rounded text-sm font-medium break-words outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
      >
        {company}
      </Link>
      <p className="text-sm break-words text-muted-foreground">{role}</p>
      {place && <p className="mt-1.5 text-xs text-muted-foreground">{place}</p>}
      {applied_on && (
        <p className="mt-1 text-xs text-muted-foreground">Applied {formatDay(applied_on)}</p>
      )}
    </>
  );
}

const PAGE_SIZE = 20;

function ApplicationTable({ filters }: { filters: SharedFilters }) {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const query = useApplications({
    ...filters,
    status,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  });

  return (
    <div className="grid gap-4">
      <NativeSelect
        aria-label="Filter by status"
        className="w-44"
        value={status}
        onChange={(event) => {
          setStatus(event.target.value);
          setPage(0);
        }}
      >
        <option value="">Any status</option>
        {Object.entries(APPLICATION_STATUSES).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </NativeSelect>
      <QueryState query={query} errorTitle="Your table didn't load" skeletonClassName="h-72">
        {({ items, total }) =>
          items.length > 0 ? (
            <>
              <div className="overflow-x-auto rounded-xl border bg-card px-5">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs text-muted-foreground">
                    <tr className="border-b [&>th]:py-3 [&>th]:pr-4 [&>th]:font-normal">
                      <th>Company</th>
                      <th>Status</th>
                      <th className="max-md:hidden">Location</th>
                      <th className="max-md:hidden">Applied</th>
                      <th className="max-lg:hidden">Resume</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {items.map((item) => (
                      <tr key={item.id} className="[&>td]:py-3 [&>td]:pr-4">
                        <td>
                          <Link
                            href={`/applications/${item.id}`}
                            className="font-medium break-words hover:underline"
                          >
                            {item.company}
                          </Link>
                          <p className="text-xs break-words text-muted-foreground">{item.role}</p>
                        </td>
                        <td>
                          <Badge variant="secondary">{APPLICATION_STATUSES[item.status]}</Badge>
                        </td>
                        <td className="text-muted-foreground max-md:hidden">
                          {item.location || (item.work_mode && WORK_MODES[item.work_mode])}
                        </td>
                        <td className="whitespace-nowrap text-muted-foreground max-md:hidden">
                          {item.applied_on ? formatDay(item.applied_on) : "Not yet"}
                        </td>
                        <td className="text-muted-foreground max-lg:hidden">
                          {item.resume_version}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {total > PAGE_SIZE && (
                <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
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
            </>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No applications match these filters.
            </p>
          )
        }
      </QueryState>
    </div>
  );
}
