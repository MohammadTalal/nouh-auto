import Link from "next/link";
import { notFound } from "next/navigation";
import { getDealerBySlug } from "@/lib/db/dealers";

// placeholder home page; the real one arrives in Phase 4
export default async function HomePage({ params }: PageProps<"/[dealer]">) {
  const { dealer: slug } = await params;
  const dealer = await getDealerBySlug(slug);
  if (!dealer) notFound();

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-3xl font-semibold">{dealer.name}</h1>
      <p className="text-muted-foreground">
        {[dealer.city, dealer.province].filter(Boolean).join(", ")}
      </p>
      <Link
        href="/inventory"
        className="flex min-h-11 items-center rounded-md bg-brand px-5 font-medium text-brand-foreground"
      >
        Browse our inventory
      </Link>
    </main>
  );
}
