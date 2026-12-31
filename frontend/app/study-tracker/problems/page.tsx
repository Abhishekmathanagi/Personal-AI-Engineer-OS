import type { Metadata } from "next";
import { Suspense } from "react";

import { ProblemsPage } from "@/components/problems/problems-page";
import { PageSkeleton } from "@/components/shared/page-skeleton";

export const metadata: Metadata = { title: "DSA Problems" };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProblemsPage />
    </Suspense>
  );
}
