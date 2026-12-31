export function getGreeting(hour: number): string {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 22) return "Good evening";
  return "Working late";
}

export function getDayMessage(done: number, total: number): string {
  const left = total - done;
  if (total === 0) return "Nothing planned for today. Add a goal to get started.";
  if (left === 0) return "Everything planned for today is done.";
  return `${left} ${left === 1 ? "goal" : "goals"} left for today.`;
}
