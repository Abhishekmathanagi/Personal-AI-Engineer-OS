import type { Metadata } from "next";

import { ModulePreview } from "@/components/shared/module-preview";

export const metadata: Metadata = { title: "Study Tracker" };

export default function StudyTrackerPage() {
  return <ModulePreview href="/study-tracker" />;
}
