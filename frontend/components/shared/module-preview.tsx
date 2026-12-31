import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PlannedFeatures } from "@/components/shared/planned-features";
import { Button } from "@/components/ui/button";
import { getNavItem } from "@/lib/navigation";

export function ModulePreview({ href }: { href: string }) {
  const item = getNavItem(href);
  const Icon = item.icon;

  return (
    <>
      <PageHeader title={item.title} description={item.description} />
      <EmptyState
        icon={<Icon />}
        title="Nothing here yet"
        description={`This page is not built yet. Its features arrive in phase ${item.planned?.phase}.`}
        action={
          <Button asChild variant="outline">
            <Link href="/dashboard">
              <ArrowLeft aria-hidden />
              Back to dashboard
            </Link>
          </Button>
        }
      />
      <PlannedFeatures item={item} />
    </>
  );
}
