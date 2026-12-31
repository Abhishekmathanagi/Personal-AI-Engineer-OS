import type { Metadata } from "next";

import { ModulePreview } from "@/components/shared/module-preview";

export const metadata: Metadata = { title: "Daily Goals" };

export default function GoalsPage() {
  return <ModulePreview href="/goals" />;
}
