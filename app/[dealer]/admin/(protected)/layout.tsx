import { AdminShell } from "@/components/layout/AdminShell";
import { requireDealerMember } from "@/lib/auth/guards";
import { logout } from "../actions";

// every page under here needs a logged-in member of this dealer
export default async function ProtectedLayout({
  children,
  params,
}: LayoutProps<"/[dealer]/admin">) {
  const { dealer: slug } = await params;
  const { dealer } = await requireDealerMember(slug);

  return (
    <AdminShell dealerName={dealer.name} logoutAction={logout}>
      {children}
    </AdminShell>
  );
}
