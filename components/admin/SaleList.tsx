import Link from "next/link";
import { contractDate } from "@/lib/dates";
import type { SaleRow } from "@/lib/db/sales";
import { DEAL_TYPE_LABEL } from "@/lib/validation/deal";
import { DealStatusBadge } from "./DealStatusBadge";

// one customer's deals with their status; each opens the deal
export function SaleList({ rows }: { rows: SaleRow[] }) {
  return (
    <ul className="flex flex-col divide-y rounded-lg border">
      {rows.map((row) => (
        <li key={row.id}>
          <Link
            href={`/admin/sales/${row.id}`}
            className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-1 p-3 hover:bg-muted"
          >
            <span className="font-medium">{row.car}</span>
            <span className="flex items-center gap-3 text-sm text-muted-foreground">
              {DEAL_TYPE_LABEL[row.dealType]}
              {row.wholesale ? " · Wholesale" : ""}
              <span>{contractDate(row.saleDate)}</span>
              <DealStatusBadge status={row.status} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
