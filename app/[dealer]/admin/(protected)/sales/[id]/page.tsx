import Link from "next/link";
import { notFound } from "next/navigation";
import { SaleForm } from "@/components/admin/SaleForm";
import { requireDealerMember } from "@/lib/auth/guards";
import { adminListTeam } from "@/lib/db/invites";
import { adminGetParties, adminGetSale } from "@/lib/db/sales";
import { vehicleTitle } from "@/lib/sales/contract";
import { sessionClient } from "@/lib/supabase/session";
import { saleSchema } from "@/lib/validation/sale";
import { deleteSaleAction, saveSaleAction } from "../actions";

// one sale: the form while it is a draft. Never cached.
export default async function AdminSalePage({
  params,
}: PageProps<"/[dealer]/admin/sales/[id]">) {
  const { dealer: slug, id } = await params;
  const { dealer } = await requireDealerMember(slug);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await sessionClient();
  const sale = await adminGetSale(supabase, dealer.id, id);
  if (!sale) notFound();

  const [parties, team] = await Promise.all([
    adminGetParties(supabase, dealer, sale.customerId, sale.vehicleId),
    adminListTeam(supabase, dealer.id),
  ]);
  const details = saleSchema.safeParse(sale.details);
  if (!parties || !details.success) notFound();

  return (
    <main className="flex max-w-4xl flex-col gap-4 p-4">
      <Link
        href={`/admin/customers/${sale.customerId}`}
        className="text-sm underline"
      >
        Back to {parties.purchaser.name}
      </Link>
      <h1 className="text-xl font-semibold">
        Sale: {vehicleTitle(parties.vehicle) || "car removed"}
      </h1>
      <p className="text-sm text-muted-foreground">
        Draft. Nothing is final until you finalize the contract.
      </p>
      <SaleForm
        saleId={sale.id}
        customerId={sale.customerId}
        parties={parties}
        initial={details.data}
        managers={team
          .filter((member) => member.fullName)
          .map((member) => ({
            name: member.fullName,
            registrationNumber: member.registrationNumber,
          }))}
        save={saveSaleAction}
        remove={deleteSaleAction}
      />
    </main>
  );
}
