import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/shared/page-skeleton";
import { StudyPage } from "@/components/study/study-page";

export const metadata: Metadata = { title: "Study Tracker" };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <StudyPage />
    </Suspense>
  );
}
