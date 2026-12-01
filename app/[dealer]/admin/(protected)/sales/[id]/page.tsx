import { PageTitle } from "@/components/admin/AdminParts";
import { FileText, Receipt } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SaleForm } from "@/components/admin/SaleForm";
import { buttonVariants } from "@/components/ui/button";
import { requireDealerMember } from "@/lib/auth/guards";
import { contractDate } from "@/lib/dates";
import { adminListTeam } from "@/lib/db/invites";
import { adminGetParties, adminGetSale } from "@/lib/db/sales";
import { contractMoney, parseMoney } from "@/lib/finance/sale";
import { readSnapshot, vehicleTitle } from "@/lib/sales/contract";
import { sessionClient } from "@/lib/supabase/session";
import { cn } from "@/lib/utils";
import { saleSchema } from "@/lib/validation/sale";
import {
  deleteSaleAction,
  finalizeSaleAction,
  saveSaleAction,
} from "../actions";

// one sale: the form while it is a draft, a short summary once it is final. Never cached.
export default async function AdminSalePage({
  params,
  searchParams,
}: PageProps<"/[dealer]/admin/sales/[id]">) {
  const [{ dealer: slug, id }, query] = await Promise.all([
    params,
    searchParams,
  ]);
  const { dealer } = await requireDealerMember(slug);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await sessionClient();
  const sale = await adminGetSale(supabase, dealer.id, id);
  if (!sale) notFound();
  const contractLink = `/admin/sales/${sale.id}/contract`;

  if (sale.status === "final") {
    // a final sale shows what was stored, whatever changed since
    const contract = readSnapshot(sale.snapshot);
    if (!contract) notFound();
    return (
      <main className="flex max-w-4xl flex-col gap-4 p-4">
        <Link href="/admin/sales" className="text-sm underline">
          Back to sales
        </Link>
        <PageTitle icon={Receipt} section="customers">
          Sale: {vehicleTitle(contract.vehicle)}
        </PageTitle>
        <p className="text-sm">
          <span className="rounded-full bg-foreground px-2 py-0.5 text-xs font-semibold text-background">
            Final
          </span>{" "}
          This contract is final and can no longer be changed.
        </p>
        {query.car === "not-marked" && (
          <p role="alert" className="text-sm text-destructive">
            The contract is final, but the car could not be marked as sold. Mark
            it as sold in Inventory.
          </p>
        )}
        <dl className="grid gap-3 rounded-lg border p-4 text-sm sm:grid-cols-2">
          {[
            ["Purchaser", contract.purchaser.name],
            ["Date", contractDate(contract.details.saleDate)],
            ["Stock #", contract.vehicle.stockNumber],
            ["VIN #", contract.vehicle.vin],
            [
              "Selling price",
              contractMoney(parseMoney(contract.details.sellingPrice) ?? 0),
            ],
            [
              "Total balance due",
              contractMoney(contract.totals.totalBalanceDueCents),
            ],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium">{value || "—"}</dd>
            </div>
          ))}
        </dl>
        <Link
          href={contractLink}
          className={cn(buttonVariants(), "btn-primary h-11 self-start px-6")}
        >
          <FileText aria-hidden className="size-4" />
          Open the contract
        </Link>
      </main>
    );
  }

  const [loaded, team] = await Promise.all([
    adminGetParties(supabase, dealer, sale.customerId, sale.vehicleId),
    adminListTeam(supabase, dealer.id),
  ]);
  const details = saleSchema.safeParse(sale.details);
  if (!loaded || !details.success) notFound();
  const { parties } = loaded;

  return (
    <main className="flex max-w-4xl flex-col gap-4 p-4">
      <Link
        href={`/admin/customers/${sale.customerId}`}
        className="text-sm underline"
      >
        Back to {parties.purchaser.name}
      </Link>
      <PageTitle icon={Receipt} section="customers">
        Sale: {vehicleTitle(parties.vehicle) || "car removed"}
      </PageTitle>
      <p className="text-sm text-muted-foreground">
        Draft. Nothing is final until you finalize the contract.{" "}
        <Link href={contractLink} className="underline">
          Preview the saved draft as a contract
        </Link>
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
        finalize={finalizeSaleAction}
      />
    </main>
  );
}
