import { keepPreviousData } from "@tanstack/react-query";

import { useApiQuery } from "@/hooks/use-api-query";
import { api, withQuery } from "@/lib/api/client";
import type { Range } from "@/lib/analytics";
import type { Day } from "@/lib/dates";
import { analyticsSchema, weeklyReportSchema } from "@/types/api";

export function useAnalytics(range: Range) {
  return useApiQuery({
    queryKey: ["analytics", range],
    queryFn: () => api(withQuery("/analytics", range), analyticsSchema),
    placeholderData: keepPreviousData,
  });
}

/** The week that contains the day. Without one, the current week. */
export function useWeeklyReport(day?: Day) {
  return useApiQuery({
    queryKey: ["report", day],
    queryFn: () => api(withQuery("/reports/weekly", { day }), weeklyReportSchema),
    placeholderData: keepPreviousData,
  });
}
