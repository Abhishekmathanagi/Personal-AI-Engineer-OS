import type { Metadata } from "next";

import { ModulePreview } from "@/components/shared/module-preview";

export const metadata: Metadata = { title: "AI Career Assistant" };

export default function AssistantPage() {
  return <ModulePreview href="/assistant" />;
}
