import type { Metadata } from "next";

import { ThemePicker } from "@/components/settings/theme-picker";
import { PageHeader } from "@/components/shared/page-header";
import { PlannedFeatures } from "@/components/shared/planned-features";
import { getNavItem } from "@/lib/navigation";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  const item = getNavItem("/settings");
  return (
    <>
      <PageHeader title={item.title} description={item.description} />
      <ThemePicker />
      <PlannedFeatures item={item} />
    </>
  );
}
