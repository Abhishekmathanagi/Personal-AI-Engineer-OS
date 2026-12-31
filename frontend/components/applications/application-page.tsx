"use client";

import { BellRing, Check, Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { ApplicationDialog } from "@/components/applications/application-dialog";
import { Interviews } from "@/components/applications/interviews";
import { ConfirmButton } from "@/components/shared/confirm-button";
import { DetailHeader, LongText, Timeline, WebLink } from "@/components/shared/detail-parts";
import { Panel } from "@/components/shared/panel";
import { QueryState } from "@/components/shared/query-state";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import {
  useApplication,
  useDeleteApplication,
  useUpdateApplication,
} from "@/hooks/use-applications";
import { useToday } from "@/hooks/use-today";
import { APPLICATION_STATUSES, WORK_MODES } from "@/lib/applications";
import { formatDateTime, formatDay, relativeDay } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { ApplicationDetail, ApplicationStatus } from "@/types/api";

export function ApplicationPage({ id }: { id: string }) {
  const router = useRouter();
  const deleteApplication = useDeleteApplication(id);
  // Once it is being deleted there is nothing left to load.
  const query = useApplication(id, deleteApplication.isIdle || deleteApplication.isError);

  return (
    <QueryState
      query={query}
      errorTitle="This application didn't load"
      skeletonClassName="h-[36rem]"
    >
      {(application) => (
        <ApplicationView
          application={application}
          onDelete={() =>
            deleteApplication.mutate(undefined, { onSuccess: () => router.push("/applications") })
          }
        />
      )}
    </QueryState>
  );
}

type ApplicationViewProps = { application: ApplicationDetail; onDelete: () => void };

function ApplicationView({ application, onDelete }: ApplicationViewProps) {
  const [editing, setEditing] = useState(false);
  const updateApplication = useUpdateApplication();

  return (
    <>
      <DetailHeader
        backHref="/applications"
        backLabel="Job Applications"
        title={application.company}
        subtitle={application.role}
        actions={
          <>
            <NativeSelect
              aria-label="Application status"
              className="w-36"
              value={application.status}
              disabled={updateApplication.isPending}
              onChange={(event) =>
                updateApplication.mutate({
                  id: application.id,
                  status: event.target.value as ApplicationStatus,
                })
              }
            >
              {Object.entries(APPLICATION_STATUSES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Pencil aria-hidden />
              Edit
            </Button>
            <ConfirmButton
              title={`Delete ${application.company}?`}
              description="Its interviews and history will be deleted too. You can't undo it."
              confirmLabel="Delete application"
              onConfirm={onDelete}
            >
              <Button variant="ghost" size="icon" aria-label="Delete application">
                <Trash2 aria-hidden />
              </Button>
            </ConfirmButton>
          </>
        }
      />
      <div className="grid gap-6">
        {application.follow_up_on && (
          <FollowUp
            day={application.follow_up_on}
            pending={updateApplication.isPending}
            onDone={() => updateApplication.mutate({ id: application.id, follow_up_on: null })}
          />
        )}
        <div className="grid items-start gap-6 lg:grid-cols-3">
          <div className="grid min-w-0 gap-6 lg:col-span-2">
            <Interviews application={application} />
            <Panel title="Notes">
              <LongText text={application.notes} empty="No notes." />
            </Panel>
            <Panel title="Job description">
              <LongText
                text={application.job_description}
                empty="Paste it in before the advert disappears."
              />
            </Panel>
          </div>
          <div className="grid min-w-0 gap-6">
            <Panel title="Details">
              <Details application={application} />
            </Panel>
            <Panel title="History">
              <Timeline
                items={application.events.toReversed().map(({ status, occurred_at }) => ({
                  text: APPLICATION_STATUSES[status],
                  when: formatDateTime(occurred_at),
                }))}
              />
            </Panel>
          </div>
        </div>
      </div>
      <ApplicationDialog
        open={editing}
        onClose={() => setEditing(false)}
        application={application}
      />
    </>
  );
}

function FollowUp({ day, pending, onDone }: { day: string; pending: boolean; onDone: () => void }) {
  const today = useToday();
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-5 py-3 text-sm">
      <BellRing aria-hidden className="size-4 text-brand" />
      <p className={cn(day < today && "text-destructive")}>
        Follow up: {relativeDay(day, today)}
        {day < today && " (overdue)"}
      </p>
      <Button variant="outline" size="sm" className="ml-auto" disabled={pending} onClick={onDone}>
        <Check aria-hidden />
        Done
      </Button>
    </div>
  );
}

function Details({ application }: { application: ApplicationDetail }) {
  const rows: [string, string | null][] = [
    ["Applied", application.applied_on && formatDay(application.applied_on)],
    ["Location", application.location],
    ["Work mode", application.work_mode && WORK_MODES[application.work_mode]],
    ["Salary range", application.salary_range],
    ["Resume version", application.resume_version],
    ["Recruiter", application.recruiter],
    ["Contact", application.contact],
  ];
  return (
    <>
      <dl className="grid gap-3 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="shrink-0 text-muted-foreground">{label}</dt>
            <dd className={cn("min-w-0 text-right break-words", !value && "text-muted-foreground")}>
              {value || "Not set"}
            </dd>
          </div>
        ))}
      </dl>
      {application.url && (
        <div className="mt-4">
          <WebLink href={application.url}>Open the job advert</WebLink>
        </div>
      )}
    </>
  );
}
