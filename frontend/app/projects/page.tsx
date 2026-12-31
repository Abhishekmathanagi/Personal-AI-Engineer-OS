import type { Metadata } from "next";

import { ModulePreview } from "@/components/shared/module-preview";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage() {
  return <ModulePreview href="/projects" />;
}
