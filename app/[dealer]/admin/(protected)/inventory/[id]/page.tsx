import { PageTitle } from "@/components/admin/AdminParts";
import { Car } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PhotoUploader } from "@/components/admin/PhotoUploader";
import { VehicleActions } from "@/components/admin/VehicleActions";
import { VehicleForm } from "@/components/admin/VehicleForm";
import { AdminStatusBadge } from "@/components/admin/AdminParts";
import { requireDealerMember } from "@/lib/auth/guards";
import { todayIn } from "@/lib/dates";
import { adminGetVehicle } from "@/lib/db/admin-vehicles";
import { sessionClient } from "@/lib/supabase/session";
import {
  addPhotoAction,
  decodeVinAction,
  deletePhotoAction,
  deleteVehicleAction,
  duplicateVehicleAction,
  reorderPhotosAction,
  saveVehicleAction,
  setVehicleStatusAction,
} from "../actions";

export default async function EditVehiclePage({
  params,
}: PageProps<"/[dealer]/admin/inventory/[id]">) {
  const { dealer: slug, id } = await params;
  const { dealer } = await requireDealerMember(slug);
  const vehicle = /^[0-9a-f-]{36}$/i.test(id)
    ? await adminGetVehicle(await sessionClient(), dealer.id, id)
    : null;
  if (!vehicle) notFound();

  return (
    <main className="flex flex-col gap-8 p-4">
      <div className="flex flex-col gap-3">
        <Link href="/admin/inventory" className="text-sm underline">
          Back to inventory
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <PageTitle icon={Car} section="inventory">
            {vehicle.title}
          </PageTitle>
          <AdminStatusBadge status={vehicle.status} />
        </div>
        <VehicleActions
          vehicleId={vehicle.id}
          status={vehicle.status}
          actions={{
            setStatus: setVehicleStatusAction,
            duplicate: duplicateVehicleAction,
            remove: deleteVehicleAction,
          }}
        />
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Photos</h2>
        <PhotoUploader
          vehicleId={vehicle.id}
          dealerId={dealer.id}
          photos={vehicle.photos}
          actions={{
            addPhoto: addPhotoAction,
            reorder: reorderPhotosAction,
            removePhoto: deletePhotoAction,
          }}
        />
      </section>

      <VehicleForm
        today={todayIn(dealer.timezone)}
        key={vehicle.id}
        vehicle={{ id: vehicle.id, values: vehicle.values }}
        actions={{ save: saveVehicleAction, decodeVin: decodeVinAction }}
      />
    </main>
  );
}
