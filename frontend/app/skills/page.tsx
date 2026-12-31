import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/shared/page-skeleton";
import { SkillsPage } from "@/components/skills/skills-page";

export const metadata: Metadata = { title: "Skills" };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SkillsPage />
    </Suspense>
  );
}
