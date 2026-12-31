import type { Metadata } from "next";

import { Greeting } from "@/components/dashboard/greeting";
import { ModuleGrid } from "@/components/dashboard/module-grid";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <>
      <Greeting />
      <h2 className="mt-8 mb-4 text-sm font-medium">Your workspace</h2>
      <ModuleGrid />
    </>
  );
}
