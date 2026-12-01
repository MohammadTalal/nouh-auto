import Link from "next/link";
import { contractDate } from "@/lib/dates";
import type { SaleRow } from "@/lib/db/sales";

// sales with their status; each opens the sale
export function SaleList({
  rows,
  showCustomer,
}: {
  rows: SaleRow[];
  showCustomer: boolean;
}) {
  return (
    <ul className="flex flex-col divide-y rounded-lg border">
      {rows.map((row) => (
        <li key={row.id}>
          <Link
            href={`/admin/sales/${row.id}`}
            className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-1 p-3 hover:bg-muted"
          >
            <span className="font-medium">
              {showCustomer && row.customerName
                ? `${row.customerName} · ${row.car}`
                : row.car}
            </span>
            <span className="flex items-center gap-3 text-sm text-muted-foreground">
              {contractDate(row.saleDate)}
              <span
                className={
                  row.status === "final"
                    ? "rounded-full bg-foreground px-2 py-0.5 text-xs font-semibold text-background"
                    : "rounded-full border px-2 py-0.5 text-xs font-semibold"
                }
              >
                {row.status === "final" ? "Final" : "Draft"}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
