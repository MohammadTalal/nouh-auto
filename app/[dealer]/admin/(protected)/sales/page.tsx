import { PageTitle, EmptyState } from "@/components/admin/AdminParts";
import { FilePlus2, Receipt, SearchX } from "lucide-react";
import Link from "next/link";
import { DealTable } from "@/components/admin/DealTable";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireDealerMember } from "@/lib/auth/guards";
import { adminListSales } from "@/lib/db/sales";
import { sessionClient } from "@/lib/supabase/session";
import { cn } from "@/lib/utils";

// every deal of the dealer, newest first, also of customers who were deleted
export default async function AdminDealsPage({
  params,
  searchParams,
}: PageProps<"/[dealer]/admin/sales">) {
  const [{ dealer: slug }, query] = await Promise.all([params, searchParams]);
  const { dealer } = await requireDealerMember(slug);
  const search = typeof query.q === "string" ? query.q.slice(0, 100) : "";
  const rows = await adminListSales(await sessionClient(), dealer.id, {
    search,
  });

  return (
    <main className="flex flex-col gap-4 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <PageTitle icon={Receipt} section="customers" className="mr-auto">
          Deals
        </PageTitle>
        <Link
          href="/admin/sales/new"
          className={cn(buttonVariants(), "btn-primary h-11 gap-2 px-4")}
        >
          <FilePlus2 aria-hidden className="size-4" />
          Create new deal
        </Link>
      </div>

      <form role="search" className="flex max-w-xl gap-2">
        <Input
          type="search"
          name="q"
          defaultValue={search}
          aria-label="Search deals"
          placeholder="Name, phone, email, VIN or stock number"
          autoComplete="off"
          className="h-11"
        />
        <Button type="submit" variant="outline" className="h-11 px-4">
          Search
        </Button>
      </form>

      {rows.length === 0 ? (
        <EmptyState
          icon={search ? SearchX : Receipt}
          title={search ? "No deal matches that search." : "No deals yet."}
        />
      ) : (
        <DealTable rows={rows} timeZone={dealer.timezone} />
      )}
    </main>
  );
}
