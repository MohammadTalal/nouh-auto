import { InventoryListing } from "../_listing/InventoryListing";

export default async function SoldPage({
  params,
  searchParams,
}: PageProps<"/[dealer]/sold">) {
  const [{ dealer: slug }, query] = await Promise.all([params, searchParams]);

  return (
    <InventoryListing
      slug={slug}
      searchParams={query}
      status="sold"
      basePath="/sold"
      title="Sold cars"
      emptyText="No sold cars to show yet."
    />
  );
}
