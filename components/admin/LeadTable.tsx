import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import type { AdminLead, LeadStatus, LeadType } from "@/lib/db/leads";
import { cn } from "@/lib/utils";

type Props = {
  rows: AdminLead[];
  filters: { type?: LeadType; status?: LeadStatus };
};

export const LEAD_TYPE_LABELS: Record<LeadType, string> = {
  contact: "Contact",
  vehicle_inquiry: "Car question",
  test_drive: "Test drive",
  trade_in: "Trade-in",
};

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  closed: "Closed",
};

const STATUS_STYLES: Record<LeadStatus, string> = {
  new: "bg-emerald-100 text-emerald-900",
  contacted: "bg-amber-100 text-amber-900",
  closed: "bg-muted text-muted-foreground",
};

const selectClass =
  "h-11 rounded-lg border border-input bg-background px-3 text-sm";

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2.5 py-0.5 text-xs font-medium",
        STATUS_STYLES[status],
      )}
    >
      {LEAD_STATUS_LABELS[status]}
    </span>
  );
}

// shown in the dealer's own time zone on the page that renders it
export function formatLeadDate(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function LeadTable({
  rows,
  filters,
  timeZone,
}: Props & { timeZone: string }) {
  const filtered = Boolean(filters.type || filters.status);

  return (
    <div className="flex flex-col gap-4">
      <form className="flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="type">
          Type
        </label>
        <select
          id="type"
          name="type"
          defaultValue={filters.type ?? ""}
          className={selectClass}
        >
          <option value="">All types</option>
          {Object.entries(LEAD_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="status">
          Status
        </label>
        <select
          id="status"
          name="status"
          defaultValue={filters.status ?? ""}
          className={selectClass}
        >
          <option value="">All statuses</option>
          {Object.entries(LEAD_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")}
        >
          Apply
        </button>
      </form>

      {rows.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <p className="font-medium">
            {filtered ? "No leads match these filters." : "No leads yet."}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {filtered ? (
              <Link href="/admin/leads" className="underline">
                Show all leads
              </Link>
            ) : (
              "Messages from your website will show up here."
            )}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((lead) => (
            <li key={lead.id}>
              <Link
                href={`/admin/leads/${lead.id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border p-3 hover:bg-muted"
              >
                <span className="min-w-40 flex-1 font-medium">{lead.name}</span>
                <span className="text-sm">{LEAD_TYPE_LABELS[lead.type]}</span>
                {lead.vehicle && (
                  <span className="text-sm text-muted-foreground">
                    {lead.vehicle.title}
                  </span>
                )}
                <span className="text-sm text-muted-foreground">
                  {formatLeadDate(lead.createdAt, timeZone)}
                </span>
                <LeadStatusBadge status={lead.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
