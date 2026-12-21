import { PageTitle } from "@/components/admin/AdminParts";
import { FilePlus2 } from "lucide-react";
import Link from "next/link";
import { DealCreateForm } from "@/components/admin/DealCreateForm";
import { requireDealerMember } from "@/lib/auth/guards";
import { todayIn } from "@/lib/dates";
import { adminGetCustomer } from "@/lib/db/customers";
import { adminListTeam } from "@/lib/db/invites";
import { adminListSaleCars } from "@/lib/db/sales";
import { contractMoney } from "@/lib/finance/sale";
import { vehicleTitle } from "@/lib/sales/contract";
import { sessionClient } from "@/lib/supabase/session";
import { isId } from "@/lib/validation/deal";
import { createDealAction, searchCustomersAction } from "../actions";

// Create deal (SPEC 29). ?customer= picks the first buyer, after "Add new customer".
export default async function AdminNewDealPage({
  params,
  searchParams,
}: PageProps<"/[dealer]/admin/sales/new">) {
  const [{ dealer: slug }, query] = await Promise.all([params, searchParams]);
  const { dealer, userId } = await requireDealerMember(slug);
  const supabase = await sessionClient();
  const customerId = isId(query.customer) ? query.customer : null;
  const [cars, team, customer] = await Promise.all([
    adminListSaleCars(supabase, dealer.id),
    adminListTeam(supabase, dealer.id),
    customerId ? adminGetCustomer(supabase, dealer.id, customerId) : null,
  ]);
  const people = team
    .map((member) => ({
      id: member.userId,
      name: member.fullName || member.email || "Team member",
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <main className="flex max-w-4xl flex-col gap-4 p-4">
      <Link href="/admin/sales" className="text-sm underline">
        Back to deals
      </Link>
      <PageTitle icon={FilePlus2} section="customers">
        Create new deal
      </PageTitle>
      {query.photo === "failed" && (
        <p role="alert" className="text-sm text-destructive">
          The customer was saved, but the licence photo was not. Add it later
          from the customer&apos;s page.
        </p>
      )}
      <DealCreateForm
        today={todayIn(dealer.timezone)}
        cars={cars
          .filter((car) => car.status !== "sold")
          .map((car) => ({
            id: car.id,
            label: [
              vehicleTitle(car),
              `Stock ${car.stockNumber}`,
              car.priceCents === null
                ? null
                : `$${contractMoney(car.priceCents)}`,
            ]
              .filter(Boolean)
              .join(" · "),
          }))}
        team={people}
        customer={
          customer && customerId
            ? {
                id: customerId,
                name: `${customer.firstName} ${customer.lastName}`,
                phone: customer.phone,
              }
            : null
        }
        salesPersonId={people.some((p) => p.id === userId) ? userId : ""}
        create={createDealAction}
        search={searchCustomersAction}
      />
    </main>
  );
}
