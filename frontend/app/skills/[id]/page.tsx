import type { Metadata } from "next";
import { Suspense } from "react";

import { SkillPage } from "@/components/skills/skill-page";
import { PageSkeleton } from "@/components/shared/page-skeleton";

export const metadata: Metadata = { title: "Skill" };

export default function Page({ params }: PageProps<"/skills/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      {params.then(({ id }) => (
        <SkillPage key={id} id={id} />
      ))}
    </Suspense>
  );
}
