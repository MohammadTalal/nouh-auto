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
      <h1 className="text-xl font-semibold">Sales</h1>
      <p className="text-sm text-muted-foreground">
        To start a sale, open a customer and press New sale.
      </p>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No sales yet.</p>
      ) : (
        <SaleList rows={rows} showCustomer />
      )}
    </main>
  );
}
