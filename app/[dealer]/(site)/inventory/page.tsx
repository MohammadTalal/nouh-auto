import { InventoryListing } from "../_listing/InventoryListing";

export default async function InventoryPage({
  params,
  searchParams,
}: PageProps<"/[dealer]/inventory">) {
  const [{ dealer: slug }, query] = await Promise.all([params, searchParams]);

  return (
    <InventoryListing
      slug={slug}
      searchParams={query}
      status="available"
      basePath="/inventory"
      title="Used cars for sale"
      emptyText="We have no cars listed right now. Please check back soon."
    />
  );
}
