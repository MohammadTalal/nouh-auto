import { requireDealerMember } from "@/lib/auth/guards";

// placeholder; this page arrives in Phase 4
export default async function AdminSettingsPage({
  params,
}: PageProps<"/[dealer]/admin/settings">) {
  const { dealer: slug } = await params;
  await requireDealerMember(slug);

  return (
    <main className="p-4">
      <h1 className="text-xl font-semibold">Settings</h1>
      <p className="text-muted-foreground">Coming in Phase 4.</p>
    </main>
  );
}
