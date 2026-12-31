import type { Metadata } from "next";

import { ModulePreview } from "@/components/shared/module-preview";

export const metadata: Metadata = { title: "Job Applications" };

export default function ApplicationsPage() {
  return <ModulePreview href="/applications" />;
}
