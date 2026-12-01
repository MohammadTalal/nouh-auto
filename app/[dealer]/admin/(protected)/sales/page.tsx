import { PageTitle, EmptyState } from "@/components/admin/AdminParts";
import { Receipt } from "lucide-react";
import { SaleList } from "@/components/admin/SaleList";
import { requireDealerMember } from "@/lib/auth/guards";
import { adminListSales } from "@/lib/db/sales";
import { sessionClient } from "@/lib/supabase/session";

// every sale of the dealer, newest first, also of customers who were deleted
export default async function AdminSalesPage({
  params,
}: PageProps<"/[dealer]/admin/sales">) {
  const { dealer: slug } = await params;
  const { dealer } = await requireDealerMember(slug);
  const rows = await adminListSales(await sessionClient(), dealer.id);

  return (
    <main className="flex max-w-4xl flex-col gap-4 p-4">
      <PageTitle icon={Receipt} section="customers">
        Sales
      </PageTitle>
      <p className="text-sm text-muted-foreground">
        To start a sale, open a customer and press New sale.
      </p>
      {rows.length === 0 ? (
        <EmptyState icon={Receipt} title="No sales yet." />
      ) : (
        <SaleList rows={rows} showCustomer />
      )}
    </main>
  );
}
