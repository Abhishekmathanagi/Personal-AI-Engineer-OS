import {
  useQuery,
  type QueryKey,
  type UseQueryOptions,
  type UseQueryResult,
} from "@tanstack/react-query";

import { useClientValue } from "@/hooks/use-client-value";

/**
 * Loads data from the backend. Use this instead of `useQuery`.
 * The server sends pages without data, and the browser's first render must match them.
 * Another part of the page may have loaded the same data already, so it is held back until then.
 */
export function useApiQuery<Data, Key extends QueryKey>(
  options: UseQueryOptions<Data, Error, Data, Key>,
): UseQueryResult<Data> {
  const query = useQuery(options);
  const started = useClientValue(() => true, false);
  if (started) return query;
  // Copying the result would make the library re-render for every field, so this only covers two.
  return Object.create(query, { data: { value: undefined }, error: { value: null } });
}
