import { useMe } from "@/hooks/use-me";
import { todayIn, type Day } from "@/lib/dates";

/** Today in the profile's timezone. Use it in components that show loaded data. */
export function useToday(): Day {
  const { data: user } = useMe();
  return todayIn(user?.timezone);
}
