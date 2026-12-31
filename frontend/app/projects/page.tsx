import type { Metadata } from "next";
import { Suspense } from "react";

import { ProjectsPage } from "@/components/projects/projects-page";
import { PageSkeleton } from "@/components/shared/page-skeleton";

export const metadata: Metadata = { title: "Projects" };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProjectsPage />
    </Suspense>
  );
}
