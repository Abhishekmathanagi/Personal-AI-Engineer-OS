import type { Metadata } from "next";
import { Suspense } from "react";

import { AssistantPage } from "@/components/assistant/assistant-page";
import { PageSkeleton } from "@/components/shared/page-skeleton";

export const metadata: Metadata = { title: "AI Career Assistant" };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AssistantPage />
    </Suspense>
  );
}
