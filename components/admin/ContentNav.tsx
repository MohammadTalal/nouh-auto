import Link from "next/link";
import { cn } from "@/lib/utils";

const ITEMS = [
  ["reviews", "Reviews"],
  ["team", "Team"],
  ["pages", "Pages"],
] as const;

export function ContentNav({
  current,
}: {
  current: "reviews" | "team" | "pages";
}) {
  return (
    <nav aria-label="Content" className="flex flex-wrap gap-1 border-b pb-2">
      {ITEMS.map(([key, label]) => (
        <Link
          key={key}
          href={`/admin/content/${key}`}
          aria-current={key === current ? "page" : undefined}
          className={cn(
            "flex min-h-11 items-center rounded-md px-3 text-sm",
            key === current
              ? "bg-muted font-semibold"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
