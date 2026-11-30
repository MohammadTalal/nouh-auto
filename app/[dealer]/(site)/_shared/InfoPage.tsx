import { notFound } from "next/navigation";
import { getDealerBySlug } from "@/lib/db/dealers";
import type { DealerPublic } from "@/lib/db/models";

type Props = {
  slug: string;
  title: (dealer: DealerPublic) => string;
  isOn?: (dealer: DealerPublic) => boolean;
  children: (
    dealer: DealerPublic,
  ) => React.ReactNode | Promise<React.ReactNode>;
};

// loads the dealer, returns 404 when the page's feature is off, and frames the page
export async function InfoPage({ slug, title, isOn, children }: Props) {
  const dealer = await getDealerBySlug(slug);
  if (!dealer || (isOn && !isOn(dealer))) notFound();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">
      <h1 className="text-3xl font-semibold">{title(dealer)}</h1>
      {await children(dealer)}
    </main>
  );
}
