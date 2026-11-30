import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { TEST_DEALERS } from "@/lib/tenant/host-check-data";
import { getCachedStamp, refreshStamp } from "./host-check";

// temporary host-check page for subtask 0.8; replaced in Phase 1
export default function HostCheckPage({ params }: PageProps<"/[dealer]">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <HostCheck params={params} />
      </Suspense>
    </main>
  );
}

async function HostCheck({ params }: Pick<PageProps<"/[dealer]">, "params">) {
  const { dealer: slug } = await params;
  const name = TEST_DEALERS[slug];
  if (!name) notFound();
  const stamp = await getCachedStamp(slug);

  return (
    <>
      <h1 className="text-2xl font-semibold">{name}</h1>
      <p>Dealer slug: {slug}</p>
      <p>
        Cached at: <span data-testid="stamp">{stamp}</span>
      </p>
      <form action={refreshStamp.bind(null, slug)}>
        <Button type="submit" className="bg-brand text-brand-foreground">
          Refresh cache
        </Button>
      </form>
    </>
  );
}
