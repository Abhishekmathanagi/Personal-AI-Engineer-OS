import type { Metadata } from "next";
import { Suspense } from "react";

import { AnalyticsPage } from "@/components/analytics/analytics-page";
import { PageSkeleton } from "@/components/shared/page-skeleton";

export const metadata: Metadata = { title: "Analytics" };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AnalyticsPage />
    </Suspense>
  );
}
