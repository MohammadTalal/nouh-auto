import { requireDealerMember } from "@/lib/auth/guards";

// placeholder; this page arrives in Phase 5
export default async function AdminLeadsPage({
  params,
}: PageProps<"/[dealer]/admin/leads">) {
  const { dealer: slug } = await params;
  await requireDealerMember(slug);

  return (
    <main className="p-4">
      <h1 className="text-xl font-semibold">Leads</h1>
      <p className="text-muted-foreground">Coming in Phase 5.</p>
    </main>
  );
}
