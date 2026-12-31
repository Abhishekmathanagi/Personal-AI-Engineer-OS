import { levelName } from "@/lib/skills";
import { cn } from "@/lib/utils";

/** Five steps: filled up to the level, outlined up to the target. */
export function LevelBar({ level, target }: { level: number; target: number }) {
  return (
    <div
      role="img"
      aria-label={`${levelName(level)}, target ${levelName(target)}`}
      className="flex gap-1"
    >
      {[1, 2, 3, 4, 5].map((step) => (
        <span
          key={step}
          className={cn(
            "h-1.5 flex-1 rounded-full",
            step <= level ? "bg-primary" : "bg-muted",
            step > level && step <= target && "bg-primary/25",
          )}
        />
      ))}
    </div>
  );
}
