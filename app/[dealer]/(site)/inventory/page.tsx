import { Suspense } from "react";
import { inCity } from "@/lib/seo/meta";
import { InventoryListing } from "../_listing/InventoryListing";
import { siteMetadata } from "../_shared/metadata";

const listing = {
  status: "available",
  basePath: "/inventory",
  title: "Used cars for sale",
  emptyText: "We have no cars listed right now. Please check back soon.",
} as const;

// no canonical here: the listing prints it, because it depends on the URL's filters
export async function generateMetadata({
  params,
}: PageProps<"/[dealer]/inventory">) {
  const { dealer: slug } = await params;
  return siteMetadata(slug, (dealer) => ({
    title: `Used Cars for Sale${inCity(dealer)} | ${dealer.name}`,
    description: `Browse used cars for sale at ${dealer.name}${inCity(dealer)}. Filter by make, body type and price.`,
  }));
}

// The unfiltered list is the fallback, so it is in the first HTML and cached.
// The list for this URL's filters then replaces it.
export default function InventoryPage({
  params,
  searchParams,
}: PageProps<"/[dealer]/inventory">) {
  return (
    <Suspense
      fallback={<InventoryListing params={params} query={null} {...listing} />}
    >
      <InventoryListing params={params} query={searchParams} {...listing} />
    </Suspense>
  );
}
