import type { Metadata } from "next";
import { Suspense } from "react";

import { ProjectPage } from "@/components/projects/project-page";
import { PageSkeleton } from "@/components/shared/page-skeleton";

export const metadata: Metadata = { title: "Project" };

export default function Page({ params }: PageProps<"/projects/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      {params.then(({ id }) => (
        <ProjectPage key={id} id={id} />
      ))}
    </Suspense>
  );
}
