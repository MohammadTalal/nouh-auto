import { cookies } from "next/headers";
import { AdminShell } from "@/components/layout/AdminShell";
import { ADMIN_THEME_COOKIE } from "@/lib/admin/colours";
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
  // light or dark, as chosen with the switch on this device
  const dark = (await cookies()).get(ADMIN_THEME_COOKIE)?.value === "dark";

  return (
    <AdminShell
      dealerName={dealer.name}
      newLeads={newLeads}
      dark={dark}
      calculatorDefaults={{
        taxRateBps: dealer.taxRateBps,
        annualRateBps: dealer.defaultInterestRateBps,
        termMonths: dealer.defaultTermMonths,
      }}
      logoutAction={logout}
    >
      {children}
    </AdminShell>
  );
}
