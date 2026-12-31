"use client";

import { ChevronLeft, ChevronRight, Printer } from "lucide-react";
import { useState } from "react";

import { WeeklyReportView } from "@/components/reports/weekly-report";
import { PageHeader } from "@/components/shared/page-header";
import { QueryState } from "@/components/shared/query-state";
import { Button } from "@/components/ui/button";
import { useWeeklyReport } from "@/hooks/use-insights";
import { addDays, type Day } from "@/lib/dates";
import { getNavItem } from "@/lib/navigation";
import { cn } from "@/lib/utils";

/** The browser suggests the page title as the file name. */
function saveAsPdf(start: Day) {
  const title = document.title;
  document.title = `Weekly report ${start}`;
  window.addEventListener("afterprint", () => (document.title = title), { once: true });
  window.print();
}

export function ReportsPage() {
  const { title, description } = getNavItem("/reports");
  const [day, setDay] = useState<Day>(); // empty means the current week
  const query = useWeeklyReport(day);
  const report = query.data;

  return (
    <>
      <div className="print:hidden">
        <PageHeader
          title={title}
          description={description}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="icon"
                aria-label="Previous week"
                disabled={!report}
                onClick={() => report && setDay(addDays(report.start, -7))}
              >
                <ChevronLeft aria-hidden />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Next week"
                disabled={!report || report.in_progress}
                onClick={() => report && setDay(addDays(report.start, 7))}
              >
                <ChevronRight aria-hidden />
              </Button>
              <Button disabled={!report} onClick={() => report && saveAsPdf(report.start)}>
                <Printer aria-hidden />
                Save as PDF
              </Button>
            </div>
          }
        />
      </div>
      <QueryState query={query} errorTitle="Your report didn't load" skeletonClassName="h-[40rem]">
        {(data) => (
          <div
            aria-busy={query.isPlaceholderData}
            className={cn("transition-opacity", query.isPlaceholderData && "opacity-60")}
          >
            <WeeklyReportView report={data} />
          </div>
        )}
      </QueryState>
    </>
  );
}
