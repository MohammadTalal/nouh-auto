import type { SaleStatus } from "@/lib/db/sales";
import { cn } from "@/lib/utils";
import { DEAL_STATUS_LABEL } from "@/lib/validation/deal";

// Open, Delivered or Cancelled
export function DealStatusBadge({ status }: { status: SaleStatus }) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        status === "final" && "bg-foreground text-background",
        status === "draft" && "border",
        status === "cancelled" && "border border-dashed text-muted-foreground",
      )}
    >
      {DEAL_STATUS_LABEL[status]}
    </span>
  );
}
