import Link from "next/link";
import { contractDate, localDate } from "@/lib/dates";
import type { SaleRow } from "@/lib/db/sales";
import { DEAL_TYPE_LABEL } from "@/lib/validation/deal";
import { DealStatusBadge } from "./DealStatusBadge";

const COLUMNS = [
  "First name",
  "Last name",
  "Phone",
  "Email",
  "Car",
  "VIN",
  "Stock #",
  "Odometer",
  "Type",
  "Deal date",
  "RL / WHL",
  "Status",
  "Approved by",
  "Salesperson",
  "Created",
  "Modified",
];

// the Deals list (SPEC 29); scrolls sideways on a small screen
export function DealTable({
  rows,
  timeZone,
}: {
  rows: SaleRow[];
  timeZone: string;
}) {
  return (
    <div className="relative overflow-x-auto rounded-lg border">
      <table className="w-full text-left text-sm whitespace-nowrap">
        <thead className="bg-muted text-xs text-muted-foreground">
          <tr>
            {COLUMNS.map((column) => (
              <th key={column} className="p-3 font-medium">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t align-middle hover:bg-muted">
              <td className="p-3">
                <Link
                  href={`/admin/sales/${row.id}`}
                  className="flex min-h-11 items-center font-medium underline-offset-2 hover:underline"
                  aria-label={`Open the deal of ${row.firstName} ${row.lastName}, ${row.car}`}
                >
                  {row.firstName || "—"}
                </Link>
              </td>
              <td className="p-3 font-medium">{row.lastName}</td>
              <td className="p-3">{row.phone}</td>
              <td className="p-3">{row.email}</td>
              <td className="p-3">{row.car}</td>
              <td className="p-3 font-mono text-xs">{row.vin}</td>
              <td className="p-3">{row.stockNumber}</td>
              <td className="p-3">{row.odometer}</td>
              <td className="p-3">{DEAL_TYPE_LABEL[row.dealType]}</td>
              <td className="p-3">{contractDate(row.saleDate)}</td>
              <td className="p-3">{row.wholesale ? "WHL" : "RL"}</td>
              <td className="p-3">
                <DealStatusBadge status={row.status} />
              </td>
              <td className="p-3">{row.approvedBy}</td>
              <td className="p-3">{row.salesPerson}</td>
              <td className="p-3">{localDate(row.createdAt, timeZone)}</td>
              <td className="p-3">{localDate(row.updatedAt, timeZone)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
