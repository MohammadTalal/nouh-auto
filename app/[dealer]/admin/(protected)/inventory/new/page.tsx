import { PageTitle } from "@/components/admin/AdminParts";
import { CarFront } from "lucide-react";
import Link from "next/link";
import { VehicleForm } from "@/components/admin/VehicleForm";
import { requireDealerMember } from "@/lib/auth/guards";
import { todayIn } from "@/lib/dates";
import { decodeVinAction, saveVehicleAction } from "../actions";

export default async function NewVehiclePage({
  params,
}: PageProps<"/[dealer]/admin/inventory/new">) {
  const { dealer: slug } = await params;
  const { dealer } = await requireDealerMember(slug);

  return (
    <main className="flex flex-col gap-4 p-4">
      <Link href="/admin/inventory" className="text-sm underline">
        Back to inventory
      </Link>
      <PageTitle icon={CarFront} section="inventory">
        Add car
      </PageTitle>
      <p className="text-sm text-muted-foreground">
        Enter the VIN and press Decode, then check the details. You add photos
        after the first save.
      </p>
      <VehicleForm
        today={todayIn(dealer.timezone)}
        actions={{ save: saveVehicleAction, decodeVin: decodeVinAction }}
      />
    </main>
  );
}
