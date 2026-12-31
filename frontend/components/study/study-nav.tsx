import { LinkTabs } from "@/components/shared/link-tabs";

export function StudyNav() {
  return (
    <LinkTabs
      label="Study pages"
      links={[
        { href: "/study-tracker", label: "Study sessions" },
        { href: "/study-tracker/problems", label: "DSA problems" },
      ]}
    />
  );
}
