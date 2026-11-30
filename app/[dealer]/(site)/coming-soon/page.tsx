import { InventoryListing } from "../_listing/InventoryListing";

export default async function ComingSoonPage({
  params,
  searchParams,
}: PageProps<"/[dealer]/coming-soon">) {
  const [{ dealer: slug }, query] = await Promise.all([params, searchParams]);

  return (
    <InventoryListing
      slug={slug}
      searchParams={query}
      status="coming_soon"
      basePath="/coming-soon"
      title="Coming soon"
      emptyText="No cars are on their way right now. Please check back soon."
    />
  );
}
