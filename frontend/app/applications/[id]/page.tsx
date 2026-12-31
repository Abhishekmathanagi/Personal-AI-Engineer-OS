import type { Metadata } from "next";
import { Suspense } from "react";

import { ApplicationPage } from "@/components/applications/application-page";
import { PageSkeleton } from "@/components/shared/page-skeleton";

export const metadata: Metadata = { title: "Application" };

export default function Page({ params }: PageProps<"/applications/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      {params.then(({ id }) => (
        <ApplicationPage key={id} id={id} />
      ))}
    </Suspense>
  );
}
