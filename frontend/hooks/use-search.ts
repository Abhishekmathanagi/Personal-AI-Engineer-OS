import { keepPreviousData } from "@tanstack/react-query";
import { z } from "zod";

import { useApiQuery } from "@/hooks/use-api-query";
import { api, withQuery } from "@/lib/api/client";
import { searchResultSchema } from "@/types/api";

export const SEARCH_MIN = 2;

export function useSearch(text: string) {
  const q = text.trim().slice(0, 100);
  return useApiQuery({
    queryKey: ["search", q],
    queryFn: () => api(withQuery("/search", { q }), z.array(searchResultSchema)),
    enabled: q.length >= SEARCH_MIN,
    placeholderData: keepPreviousData,
  });
}
