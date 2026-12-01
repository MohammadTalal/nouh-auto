import { PageTitle, EmptyState } from "@/components/admin/AdminParts";
import { Contact, Receipt, SearchX, UserPlus } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireDealerMember } from "@/lib/auth/guards";
import { adminListCustomers } from "@/lib/db/customers";
import { cn } from "@/lib/utils";
import { sessionClient } from "@/lib/supabase/session";

const day = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeZone }).format(
    new Date(iso),
  );

// the dealer's customers, newest first, with a search box
export default async function AdminCustomersPage({
  params,
  searchParams,
}: PageProps<"/[dealer]/admin/customers">) {
  const [{ dealer: slug }, query] = await Promise.all([params, searchParams]);
  const { dealer } = await requireDealerMember(slug);
  const search = typeof query.q === "string" ? query.q.slice(0, 100) : "";
  const rows = await adminListCustomers(
    await sessionClient(),
    dealer.id,
    search,
  );

  return (
    <main className="flex max-w-4xl flex-col gap-4 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <PageTitle icon={Contact} section="customers" className="mr-auto">
          Customers
        </PageTitle>
        <Link
          href="/admin/sales"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "h-11 gap-2 px-4",
          )}
        >
          <Receipt aria-hidden className="size-4" />
          All sales
        </Link>
        <Link
          href="/admin/customers/new"
          className={cn(buttonVariants(), "btn-primary h-11 gap-2 px-4")}
        >
          <UserPlus aria-hidden className="size-4" />
          Add a customer
        </Link>
      </div>

      <form role="search" className="flex gap-2">
        <Input
          type="search"
          name="q"
          defaultValue={search}
          aria-label="Search customers"
          placeholder="Name, phone, email or licence number"
          autoComplete="off"
          className="h-11"
        />
        <Button type="submit" variant="outline" className="h-11 px-4">
          Search
        </Button>
      </form>

      {rows.length === 0 ? (
        <EmptyState
          icon={search ? SearchX : Contact}
          title={
            search ? "No customer matches that search." : "No customers yet."
          }
        />
      ) : (
        <ul className="flex flex-col divide-y rounded-lg border">
          {rows.map((row) => (
            <li key={row.id}>
              <Link
                href={`/admin/customers/${row.id}`}
                className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-1 p-3 hover:bg-muted"
              >
                <span className="font-medium">{row.name}</span>
                <span className="text-sm text-muted-foreground">
                  {[
                    row.phone,
                    row.city,
                    `added ${day(row.createdAt, dealer.timezone)}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
