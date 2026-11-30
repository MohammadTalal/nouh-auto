import { AdminShell } from "@/components/layout/AdminShell";
import { requireDealerMember } from "@/lib/auth/guards";
import { adminCountNewLeads } from "@/lib/db/leads";
import { sessionClient } from "@/lib/supabase/session";
import { logout } from "../actions";

// every page under here needs a logged-in member of this dealer
export default async function ProtectedLayout({
  children,
  params,
}: LayoutProps<"/[dealer]/admin">) {
  const { dealer: slug } = await params;
  const { dealer } = await requireDealerMember(slug);
  const newLeads = await adminCountNewLeads(await sessionClient(), dealer.id);

  return (
    <AdminShell
      dealerName={dealer.name}
      newLeads={newLeads}
      logoutAction={logout}
    >
      {children}
    </AdminShell>
  );
}
