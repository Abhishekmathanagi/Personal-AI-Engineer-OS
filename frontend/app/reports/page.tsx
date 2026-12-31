import type { Metadata } from "next";
import { Suspense } from "react";

import { ReportsPage } from "@/components/reports/reports-page";
import { PageSkeleton } from "@/components/shared/page-skeleton";

export const metadata: Metadata = { title: "Reports" };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ReportsPage />
    </Suspense>
  );
}
