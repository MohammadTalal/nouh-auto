import { PageTitle, EmptyState } from "@/components/admin/AdminParts";
import { Car } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { requireDealerMember } from "@/lib/auth/guards";
import { adminGetCustomer } from "@/lib/db/customers";
import { adminListSaleCars } from "@/lib/db/sales";
import { contractMoney } from "@/lib/finance/sale";
import { vehicleTitle } from "@/lib/sales/contract";
import { sessionClient } from "@/lib/supabase/session";
import { startSaleAction } from "../../../../sales/actions";

// a new sale: pick one of this dealer's cars; only cars with a VIN are listed
export default async function AdminNewSalePage({
  params,
}: PageProps<"/[dealer]/admin/customers/[id]/sales/new">) {
  const { dealer: slug, id } = await params;
  const { dealer } = await requireDealerMember(slug);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await sessionClient();
  const [customer, cars] = await Promise.all([
    adminGetCustomer(supabase, dealer.id, id),
    adminListSaleCars(supabase, dealer.id),
  ]);
  if (!customer) notFound();

  return (
    <main className="flex max-w-4xl flex-col gap-4 p-4">
      <Link href={`/admin/customers/${id}`} className="text-sm underline">
        Back to {customer.firstName} {customer.lastName}
      </Link>
      <PageTitle icon={Car} section="customers">
        New sale: pick the car
      </PageTitle>
      <p className="text-sm text-muted-foreground">
        Only cars with a VIN are listed. To add a VIN, edit the car in
        Inventory.
      </p>
      {cars.length === 0 ? (
        <EmptyState icon={Car} title="No car with a VIN yet." />
      ) : (
        <ul className="flex flex-col divide-y rounded-lg border">
          {cars.map((car) => (
            <li
              key={car.id}
              className="flex flex-wrap items-center justify-between gap-3 p-3"
            >
              <div className="flex min-w-0 flex-col">
                <span className="font-medium">{vehicleTitle(car)}</span>
                <span className="text-sm text-muted-foreground">
                  {[
                    `Stock ${car.stockNumber}`,
                    `VIN ${car.vin}`,
                    car.priceCents === null
                      ? null
                      : `$${contractMoney(car.priceCents)}`,
                    car.status === "sold" ? "already marked sold" : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </div>
              <form action={startSaleAction.bind(null, id, car.id)}>
                <Button
                  type="submit"
                  variant="outline"
                  className="h-11 px-4"
                  aria-label={`Sell ${vehicleTitle(car)}, stock ${car.stockNumber}`}
                >
                  Pick this car
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
