import { PageTitle } from "@/components/admin/AdminParts";
import { Car, Plus } from "lucide-react";
import Link from "next/link";
import { z } from "zod";
import { VehicleTable } from "@/components/admin/VehicleTable";
import { buttonVariants } from "@/components/ui/button";
import { requireDealerMember } from "@/lib/auth/guards";
import { adminListVehicles } from "@/lib/db/admin-vehicles";
import { sessionClient } from "@/lib/supabase/session";
import { cn } from "@/lib/utils";
import { VEHICLE_STATUSES } from "@/lib/validation/constants";
import { setVehicleStatusAction } from "./actions";

// unknown or invalid params are ignored instead of failing
const filtersSchema = z.object({
  q: z.string().max(60).optional().catch(undefined),
  status: z.enum(VEHICLE_STATUSES).optional().catch(undefined),
  sort: z
    .enum(["newest", "oldest", "price_asc", "price_desc", "year_desc"])
    .optional()
    .catch(undefined),
});

export default async function AdminInventoryPage({
  params,
  searchParams,
}: PageProps<"/[dealer]/admin/inventory">) {
  const { dealer: slug } = await params;
  const { dealer } = await requireDealerMember(slug);
  const filters = filtersSchema.parse(await searchParams);
  const rows = await adminListVehicles(
    await sessionClient(),
    dealer.id,
    filters,
  );

  return (
    <main className="flex flex-col gap-4 p-4">
      <div className="flex items-center justify-between gap-3">
        <PageTitle icon={Car} section="inventory">
          Inventory
        </PageTitle>
        <Link
          href="/admin/inventory/new"
          className={cn(buttonVariants(), "h-11 gap-2 px-4")}
        >
          <Plus aria-hidden className="size-4" />
          Add car
        </Link>
      </div>
      <VehicleTable
        rows={rows}
        filters={filters}
        timeZone={dealer.timezone}
        setStatus={setVehicleStatusAction}
      />
    </main>
  );
}
