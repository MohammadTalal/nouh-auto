import { requireDealerMember } from "@/lib/auth/guards";

// placeholder; this page arrives in Phase 4
export default async function AdminContentPage({
  params,
}: PageProps<"/[dealer]/admin/content">) {
  const { dealer: slug } = await params;
  await requireDealerMember(slug);

  return (
    <main className="p-4">
      <h1 className="text-xl font-semibold">Content</h1>
      <p className="text-muted-foreground">Coming in Phase 4.</p>
    </main>
  );
}
