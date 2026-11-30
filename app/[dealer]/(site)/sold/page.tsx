import { Suspense } from "react";
import { inCity } from "@/lib/seo/meta";
import { InventoryListing } from "../_listing/InventoryListing";
import { siteMetadata } from "../_shared/metadata";

const listing = {
  status: "sold",
  basePath: "/sold",
  title: "Sold cars",
  emptyText: "No sold cars to show yet.",
} as const;

// no canonical here: the listing prints it, because it depends on the URL's filters
export async function generateMetadata({
  params,
}: PageProps<"/[dealer]/sold">) {
  const { dealer: slug } = await params;
  return siteMetadata(slug, (dealer) => ({
    title: `Sold Cars | ${dealer.name}`,
    description: `Cars recently sold by ${dealer.name}${inCity(dealer)}.`,
  }));
}

// The unfiltered list is the fallback, so it is in the first HTML and cached.
// The list for this URL's filters then replaces it.
export default function SoldPage({
  params,
  searchParams,
}: PageProps<"/[dealer]/sold">) {
  return (
    <Suspense
      fallback={<InventoryListing params={params} query={null} {...listing} />}
    >
      <InventoryListing params={params} query={searchParams} {...listing} />
    </Suspense>
  );
}
