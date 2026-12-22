import { cn } from "@/lib/utils";

// the dealer's tags for a car, such as CERTIFIED, in the dealer's colour
export function VehicleTags({
  tags,
  className,
}: {
  tags: string[];
  className?: string;
}) {
  if (tags.length === 0) return null;
  return (
    <ul aria-label="Tags" className={cn("flex flex-wrap gap-1.5", className)}>
      {tags.map((tag) => (
        <li
          key={tag}
          className="rounded bg-brand px-2.5 py-0.5 text-xs font-semibold tracking-wide text-brand-foreground uppercase"
        >
          {tag}
        </li>
      ))}
    </ul>
  );
}
