import type { Metadata } from "next";

import { ModulePreview } from "@/components/shared/module-preview";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage() {
  return <ModulePreview href="/reports" />;
}
