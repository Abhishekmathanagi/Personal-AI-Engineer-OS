import type { Metadata } from "next";

import { ModulePreview } from "@/components/shared/module-preview";

export const metadata: Metadata = { title: "Skills" };

export default function SkillsPage() {
  return <ModulePreview href="/skills" />;
}
