import { PageTitle } from "@/components/admin/AdminParts";
import { Inbox } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LeadActions } from "@/components/admin/LeadActions";
import {
  formatLeadDate,
  LEAD_TYPE_LABELS,
  LeadStatusBadge,
} from "@/components/admin/LeadTable";
import { buttonVariants } from "@/components/ui/button";
import { requireDealerMember } from "@/lib/auth/guards";
import { adminGetLead } from "@/lib/db/leads";
import { telHref } from "@/lib/inventory/format";
import { sessionClient } from "@/lib/supabase/session";
import { cn } from "@/lib/utils";
import { labelFor } from "@/lib/validation/constants";
import { deleteLeadAction, setLeadStatusAction } from "../actions";

const DETAIL_LABELS: Record<string, string> = {
  preferredDate: "Preferred date",
  preferredTime: "Preferred time",
  year: "Trade-in year",
  make: "Trade-in make",
  model: "Trade-in model",
  trim: "Trade-in trim",
  odometerKm: "Trade-in odometer (km)",
  condition: "Trade-in condition",
  vin: "Trade-in VIN",
  notes: "Trade-in notes",
  emailError: "Email problem",
};

const bigButton = cn(buttonVariants({ variant: "outline" }), "h-12 px-5");

export default async function AdminLeadPage({
  params,
}: PageProps<"/[dealer]/admin/leads/[id]">) {
  const { dealer: slug, id } = await params;
  const { dealer } = await requireDealerMember(slug);
  const lead = /^[0-9a-f-]{36}$/i.test(id)
    ? await adminGetLead(await sessionClient(), dealer.id, id)
    : null;
  if (!lead) notFound();

  const details = Object.entries(lead.details).filter(
    ([, value]) => typeof value === "string" || typeof value === "number",
  );

  return (
    <main className="flex max-w-3xl flex-col gap-6 p-4">
      <Link href="/admin/leads" className="text-sm underline">
        Back to leads
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <PageTitle icon={Inbox} section="leads">
          {lead.name}
        </PageTitle>
        <LeadStatusBadge status={lead.status} />
      </div>
      <p className="text-sm text-muted-foreground">
        {LEAD_TYPE_LABELS[lead.type]} ·{" "}
        {formatLeadDate(lead.createdAt, dealer.timezone)}
      </p>

      <div className="flex flex-wrap gap-2">
        {lead.phone && (
          <a href={telHref(lead.phone)} className={bigButton}>
            Call {lead.phone}
          </a>
        )}
        {lead.email && (
          <a href={`mailto:${lead.email}`} className={bigButton}>
            Email {lead.email}
          </a>
        )}
      </div>

      <LeadActions
        leadId={lead.id}
        status={lead.status}
        setStatus={setLeadStatusAction}
        remove={deleteLeadAction}
      />

      <dl className="flex flex-col">
        {lead.vehicle && (
          <div className="flex flex-col gap-1 border-b py-3">
            <dt className="text-sm text-muted-foreground">Car</dt>
            <dd>
              <Link
                href={`/admin/inventory/${lead.vehicle.id}`}
                className="underline"
              >
                {lead.vehicle.title}
              </Link>
            </dd>
          </div>
        )}
        {lead.message && (
          <div className="flex flex-col gap-1 border-b py-3">
            <dt className="text-sm text-muted-foreground">Message</dt>
            <dd className="whitespace-pre-line">{lead.message}</dd>
          </div>
        )}
        {details.map(([key, value]) => (
          <div key={key} className="flex flex-col gap-1 border-b py-3">
            <dt className="text-sm text-muted-foreground">
              {DETAIL_LABELS[key] ?? key}
            </dt>
            <dd className="whitespace-pre-line">
              {key === "preferredTime" || key === "condition"
                ? labelFor(String(value))
                : String(value)}
            </dd>
          </div>
        ))}
        <div className="flex flex-col gap-1 border-b py-3">
          <dt className="text-sm text-muted-foreground">
            Agreed to be contacted
          </dt>
          <dd>{lead.consent ? "Yes" : "No"}</dd>
        </div>
        {lead.sourceUrl && (
          <div className="flex flex-col gap-1 py-3">
            <dt className="text-sm text-muted-foreground">Sent from</dt>
            <dd className="text-sm break-all">{lead.sourceUrl}</dd>
          </div>
        )}
      </dl>
    </main>
  );
}
