import { PageTitle } from "@/components/admin/AdminParts";
import { FileText, Receipt } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DealNotes } from "@/components/admin/DealNotes";
import { ReopenDeal } from "@/components/admin/ReopenDeal";
import { DealStatusBadge } from "@/components/admin/DealStatusBadge";
import { SaleForm } from "@/components/admin/SaleForm";
import { buttonVariants } from "@/components/ui/button";
import { requireDealerMember } from "@/lib/auth/guards";
import { contractDate } from "@/lib/dates";
import { adminListCustomerChoices } from "@/lib/db/customers";
import { adminListTeam } from "@/lib/db/invites";
import { adminGetParties, adminGetSale } from "@/lib/db/sales";
import { contractMoney, parseMoney } from "@/lib/finance/sale";
import { readSnapshot, vehicleTitle } from "@/lib/sales/contract";
import { sessionClient } from "@/lib/supabase/session";
import { cn } from "@/lib/utils";
import { DEAL_TYPE_LABEL } from "@/lib/validation/deal";
import { saleSchema } from "@/lib/validation/sale";
import {
  deleteSaleAction,
  finalizeSaleAction,
  saveDealNotesAction,
  saveSaleAction,
  setDealStatusAction,
} from "../actions";

// one deal: the form while it is open, a short summary once it is delivered
// or cancelled. Never cached.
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
          Back to deals
        </Link>
        <PageTitle icon={Receipt} section="deals">
          Deal: {vehicleTitle(contract.vehicle)}
        </PageTitle>
        <p className="text-sm">
          <DealStatusBadge status="final" /> This contract is final and can no
          longer be changed.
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
            ["Co-purchaser", contract.coPurchaser?.name ?? ""],
            [
              "Deal type",
              `${DEAL_TYPE_LABEL[sale.dealType]} · ${sale.wholesale ? "Wholesale" : "Retail"}`,
            ],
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
        <DealNotes
          saleId={sale.id}
          initial={sale.notes}
          save={saveDealNotesAction}
        />
      </main>
    );
  }

  const [loaded, team, customers] = await Promise.all([
    adminGetParties(
      supabase,
      dealer,
      sale.customerId,
      sale.vehicleId,
      sale.coCustomerId,
    ),
    adminListTeam(supabase, dealer.id),
    adminListCustomerChoices(supabase, dealer.id),
  ]);
  const details = saleSchema.safeParse(sale.details);
  if (!loaded || !details.success) notFound();
  const { parties } = loaded;
  const title = vehicleTitle(parties.vehicle) || "car removed";

  if (sale.status === "cancelled") {
    return (
      <main className="flex max-w-4xl flex-col gap-4 p-4">
        <Link href="/admin/sales" className="text-sm underline">
          Back to deals
        </Link>
        <PageTitle icon={Receipt} section="deals">
          Deal: {title}
        </PageTitle>
        <p className="text-sm">
          <DealStatusBadge status="cancelled" /> This deal was cancelled. It is
          kept for your records.
        </p>
        <dl className="grid gap-3 rounded-lg border p-4 text-sm sm:grid-cols-2">
          {[
            ["Purchaser", parties.purchaser.name],
            ["Co-purchaser", parties.coPurchaser?.name ?? ""],
            [
              "Deal type",
              `${DEAL_TYPE_LABEL[sale.dealType]} · ${sale.wholesale ? "Wholesale" : "Retail"}`,
            ],
            ["Date", contractDate(details.data.saleDate)],
            ["Stock #", parties.vehicle.stockNumber],
            ["VIN #", parties.vehicle.vin],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium">{value || "—"}</dd>
            </div>
          ))}
        </dl>
        <ReopenDeal saleId={sale.id} setStatus={setDealStatusAction} />
        <DealNotes
          saleId={sale.id}
          initial={sale.notes}
          save={saveDealNotesAction}
        />
      </main>
    );
  }

  return (
    <main className="flex max-w-4xl flex-col gap-4 p-4">
      <Link href="/admin/sales" className="text-sm underline">
        Back to deals
      </Link>
      <PageTitle icon={Receipt} section="deals">
        Deal: {title}
      </PageTitle>
      <p className="text-sm text-muted-foreground">
        <DealStatusBadge status="draft" /> Nothing is final until you finalize
        the contract.{" "}
        <Link href={contractLink} className="underline">
          Preview the saved draft as a contract
        </Link>
      </p>
      <SaleForm
        saleId={sale.id}
        customerId={sale.customerId}
        parties={parties}
        initial={details.data}
        deal={{
          dealType: sale.dealType,
          wholesale: sale.wholesale,
          coCustomerId: sale.coCustomerId ?? "",
        }}
        customers={
          // a second buyer deleted since stays in the list
          sale.coCustomerId &&
          parties.coPurchaser &&
          !customers.some((c) => c.id === sale.coCustomerId)
            ? [
                ...customers,
                {
                  id: sale.coCustomerId,
                  name: parties.coPurchaser.name,
                  phone: parties.coPurchaser.phone,
                },
              ]
            : customers
        }
        notes={
          <DealNotes
            saleId={sale.id}
            initial={sale.notes}
            save={saveDealNotesAction}
          />
        }
        managers={team
          .filter((member) => member.fullName)
          .map((member) => ({
            name: member.fullName,
            registrationNumber: member.registrationNumber,
          }))}
        save={saveSaleAction}
        remove={deleteSaleAction}
        finalize={finalizeSaleAction}
        setStatus={setDealStatusAction}
      />
    </main>
  );
}
