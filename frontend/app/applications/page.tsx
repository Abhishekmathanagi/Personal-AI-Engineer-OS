import type { Metadata } from "next";
import { Suspense } from "react";

import { ApplicationsPage } from "@/components/applications/applications-page";
import { PageSkeleton } from "@/components/shared/page-skeleton";

export const metadata: Metadata = { title: "Job Applications" };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ApplicationsPage />
    </Suspense>
  );
}
