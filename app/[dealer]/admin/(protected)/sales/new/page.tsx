import { PageTitle } from "@/components/admin/AdminParts";
import { FilePlus2 } from "lucide-react";
import Link from "next/link";
import { DealCreateForm } from "@/components/admin/DealCreateForm";
import { requireDealerMember } from "@/lib/auth/guards";
import { todayIn } from "@/lib/dates";
import { adminListCustomerChoices } from "@/lib/db/customers";
import { adminListTeam } from "@/lib/db/invites";
import { adminListSaleCars } from "@/lib/db/sales";
import { contractMoney } from "@/lib/finance/sale";
import { vehicleTitle } from "@/lib/sales/contract";
import { sessionClient } from "@/lib/supabase/session";
import { createDealAction } from "../actions";

// Create deal (SPEC 29): customers are picked from the saved customers
export default async function AdminNewDealPage({
  params,
}: PageProps<"/[dealer]/admin/sales/new">) {
  const { dealer: slug } = await params;
  const { dealer, userId } = await requireDealerMember(slug);
  const supabase = await sessionClient();
  const [cars, team, customers] = await Promise.all([
    adminListSaleCars(supabase, dealer.id),
    adminListTeam(supabase, dealer.id),
    adminListCustomerChoices(supabase, dealer.id),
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
      <PageTitle icon={FilePlus2} section="deals">
        Create new deal
      </PageTitle>
      <DealCreateForm
        today={todayIn(dealer.timezone)}
        cars={cars
          .filter((car) => car.status !== "sold")
          .map((car) => ({
            id: car.id,
            priceText:
              car.priceCents === null ? "" : contractMoney(car.priceCents),
            odometer: car.odometerKm === null ? "" : String(car.odometerKm),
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
        customers={customers}
        salesPersonId={people.some((p) => p.id === userId) ? userId : ""}
        taxRateBps={dealer.taxRateBps}
        create={createDealAction}
      />
    </main>
  );
}
