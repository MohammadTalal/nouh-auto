import { notFound } from "next/navigation";
import { getDealerBySlug } from "@/lib/db/dealers";

// placeholder home page; the real one arrives in Phase 4
export default async function HomePage({ params }: PageProps<"/[dealer]">) {
  const { dealer: slug } = await params;
  const dealer = await getDealerBySlug(slug);
  if (!dealer) notFound();

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 p-8">
      <h1 className="text-3xl font-semibold">{dealer.name}</h1>
      <p className="text-muted-foreground">
        {[dealer.city, dealer.province].filter(Boolean).join(", ")}
      </p>
      <span className="rounded-md bg-brand px-4 py-2 text-brand-foreground">
        Brand colour
      </span>
    </main>
  );
}
