import Link from "next/link";
import { notFound } from "next/navigation";
import { ContractDocument } from "@/components/admin/ContractDocument";
import { PrintButton } from "@/components/admin/PrintButton";
import { requireDealerMember } from "@/lib/auth/guards";
import { adminGetParties, adminGetSale } from "@/lib/db/sales";
import { buildContract, readSnapshot } from "@/lib/sales/contract";
import { sessionClient } from "@/lib/supabase/session";
import { saleSchema } from "@/lib/validation/sale";

// The print-ready contract. It has no admin menu, so only the contract prints.
// A final sale renders from its snapshot; a draft from the saved form. Never cached.
export default async function AdminContractPage({
  params,
}: PageProps<"/[dealer]/admin/sales/[id]/contract">) {
  const { dealer: slug, id } = await params;
  const { dealer } = await requireDealerMember(slug);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await sessionClient();
  const sale = await adminGetSale(supabase, dealer.id, id);
  if (!sale) notFound();

  // open and cancelled deals print as drafts
  const draft = sale.status !== "final";
  let contract = draft ? null : readSnapshot(sale.snapshot);
  if (draft) {
    const loaded = await adminGetParties(
      supabase,
      dealer,
      sale.customerId,
      sale.vehicleId,
      sale.coCustomerId,
    );
    const details = saleSchema.safeParse(sale.details);
    if (loaded && details.success) {
      contract = buildContract(loaded.parties, details.data, loaded.text);
    }
  }
  if (!contract) notFound();

  return (
    <main className="min-h-screen bg-muted pb-8 print:bg-transparent print:pb-0">
      <div className="contract-screen-only sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b bg-background p-3">
        <Link
          href={`/admin/sales/${sale.id}`}
          className="flex min-h-11 items-center text-sm underline"
        >
          Back to the sale
        </Link>
        <PrintButton />
        <p className="text-sm text-muted-foreground">
          {draft
            ? "This is a draft. Finalize the sale before you print it to sign."
            : "Paper: Letter. Signatures and initials are left blank for a pen."}
        </p>
      </div>
      <div className="overflow-x-auto">
        <ContractDocument contract={contract} draft={draft} />
      </div>
    </main>
  );
}
