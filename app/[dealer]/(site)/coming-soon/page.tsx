import { Suspense } from "react";
import { inCity } from "@/lib/seo/meta";
import { InventoryListing } from "../_listing/InventoryListing";
import { siteMetadata } from "../_shared/metadata";

const listing = {
  status: "coming_soon",
  basePath: "/coming-soon",
  title: "Coming soon",
  emptyText: "No cars are on their way right now. Please check back soon.",
} as const;

// no canonical here: the listing prints it, because it depends on the URL's filters
export async function generateMetadata({
  params,
}: PageProps<"/[dealer]/coming-soon">) {
  const { dealer: slug } = await params;
  return siteMetadata(slug, (dealer) => ({
    title: `Coming Soon | ${dealer.name}`,
    description: `Cars arriving soon at ${dealer.name}${inCity(dealer)}.`,
  }));
}

// The unfiltered list is the fallback, so it is in the first HTML and cached.
// The list for this URL's filters then replaces it.
export default function ComingSoonPage({
  params,
  searchParams,
}: PageProps<"/[dealer]/coming-soon">) {
  return (
    <Suspense
      fallback={<InventoryListing params={params} query={null} {...listing} />}
    >
      <InventoryListing params={params} query={searchParams} {...listing} />
    </Suspense>
  );
}
