import { requireDealerMember } from "@/lib/auth/guards";

// placeholder; the inventory table arrives in Phase 2
export default async function AdminInventoryPage({
  params,
}: PageProps<"/[dealer]/admin/inventory">) {
  const { dealer: slug } = await params;
  await requireDealerMember(slug);

  return (
    <main className="p-4">
      <h1 className="text-xl font-semibold">Inventory</h1>
      <p className="text-muted-foreground">Coming in Phase 2.</p>
    </main>
  );
}
