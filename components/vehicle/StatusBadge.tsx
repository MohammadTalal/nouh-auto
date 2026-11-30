import { cn } from "@/lib/utils";
import { labelFor } from "@/lib/validation/constants";

type Status = "draft" | "coming_soon" | "available" | "sold";

const STYLES: Record<Status, string> = {
  draft: "bg-muted text-muted-foreground",
  coming_soon: "bg-amber-100 text-amber-900",
  available: "bg-emerald-100 text-emerald-900",
  sold: "bg-foreground text-background",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        STYLES[status],
      )}
    >
      {status === "sold" ? "SOLD" : labelFor(status)}
    </span>
  );
}
