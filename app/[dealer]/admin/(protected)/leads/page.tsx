import { PageTitle } from "@/components/admin/AdminParts";
import { Inbox } from "lucide-react";
import { z } from "zod";
import { LeadTable } from "@/components/admin/LeadTable";
import { requireDealerMember } from "@/lib/auth/guards";
import { adminListLeads } from "@/lib/db/leads";
import { sessionClient } from "@/lib/supabase/session";
import { LEAD_MODES } from "@/lib/validation/lead-options";

const filtersSchema = z.object({
  type: z.enum(LEAD_MODES).optional().catch(undefined),
  status: z.enum(["new", "contacted", "closed"]).optional().catch(undefined),
});

export default async function AdminLeadsPage({
  params,
  searchParams,
}: PageProps<"/[dealer]/admin/leads">) {
  const [{ dealer: slug }, query] = await Promise.all([params, searchParams]);
  const { dealer } = await requireDealerMember(slug);
  const filters = filtersSchema.parse(query);
  const rows = await adminListLeads(await sessionClient(), dealer.id, filters);

  return (
    <main className="flex max-w-4xl flex-col gap-4 p-4">
      <PageTitle icon={Inbox} section="leads">
        Leads
      </PageTitle>
      <LeadTable rows={rows} filters={filters} timeZone={dealer.timezone} />
    </main>
  );
}
