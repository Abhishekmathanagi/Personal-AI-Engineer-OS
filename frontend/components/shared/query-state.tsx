"use client";

import type { UseQueryResult } from "@tanstack/react-query";

import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type QueryStateProps<Data> = {
  query: UseQueryResult<Data>;
  errorTitle: string;
  /** Size of the grey placeholder, so the page doesn't jump when data arrives. */
  skeletonClassName: string;
  children: (data: Data) => React.ReactNode;
};

/** Shows a placeholder while loading, an error with a retry button, or the data. */
export function QueryState<Data>({
  query,
  errorTitle,
  skeletonClassName,
  children,
}: QueryStateProps<Data>) {
  if (query.data !== undefined) return children(query.data);
  if (query.error) {
    return (
      <ErrorState
        title={errorTitle}
        description={query.error.message}
        onRetry={() => void query.refetch()}
      />
    );
  }
  return <Skeleton className={cn("w-full rounded-xl", skeletonClassName)} />;
}
