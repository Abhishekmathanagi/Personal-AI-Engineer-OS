import { useMutation, useQueryClient } from "@tanstack/react-query";

/**
 * Runs a change, then reloads everything on screen that could depend on it. One finished
 * session changes the timer, the history, the charts and the dashboard together.
 */
export function useDataMutation<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () =>
      queryClient.invalidateQueries({ predicate: ({ queryKey }) => queryKey[0] !== "me" }),
  });
}
