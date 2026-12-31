import type { Metadata } from "next";

import { AccountSettings } from "@/components/settings/account-settings";
import { NotificationSettings } from "@/components/settings/notification-settings";
import { ProfileSettings } from "@/components/settings/profile-settings";
import { StudyTarget } from "@/components/settings/study-target";
import { SubjectSettings } from "@/components/settings/subject-settings";
import { ThemePicker } from "@/components/settings/theme-picker";
import { PageHeader } from "@/components/shared/page-header";
import { getNavItem } from "@/lib/navigation";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  const { title, description } = getNavItem("/settings");
  return (
    <>
      <PageHeader title={title} description={description} />
      <div className="grid gap-6">
        <ProfileSettings />
        <ThemePicker />
        <StudyTarget />
        <NotificationSettings />
        <SubjectSettings />
        <AccountSettings />
      </div>
    </>
  );
}
