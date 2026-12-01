import { PageTitle, EmptyState } from "@/components/admin/AdminParts";
import { FilePlus2, Receipt, UserRound } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CustomerDangerZone } from "@/components/admin/CustomerDangerZone";
import { CustomerForm } from "@/components/admin/CustomerForm";
import { SaleList } from "@/components/admin/SaleList";
import { buttonVariants } from "@/components/ui/button";
import { requireDealerMember } from "@/lib/auth/guards";
import { todayIn } from "@/lib/dates";
import { adminGetCustomer } from "@/lib/db/customers";
import { adminListSales } from "@/lib/db/sales";
import { signedDocumentUrl } from "@/lib/storage/server";
import { sessionClient } from "@/lib/supabase/session";
import { cn } from "@/lib/utils";
import {
  deleteCustomerAction,
  deleteLicencePhotoAction,
  saveCustomerAction,
  saveLicencePhotoAction,
} from "../actions";

// one customer: details to edit and the licence photo. Never cached.
export default async function AdminCustomerPage({
  params,
  searchParams,
}: PageProps<"/[dealer]/admin/customers/[id]">) {
  const [{ dealer: slug, id }, query] = await Promise.all([
    params,
    searchParams,
  ]);
  const { dealer } = await requireDealerMember(slug);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await sessionClient();
  const customer = await adminGetCustomer(supabase, dealer.id, id);
  if (!customer) notFound();

  const [photoUrl, sales] = await Promise.all([
    customer.licencePhotoPath
      ? signedDocumentUrl(supabase, customer.licencePhotoPath)
      : null,
    adminListSales(supabase, dealer.id, id),
  ]);
  const finalSales = sales.filter((sale) => sale.status === "final").length;
  const { id: customerId, licencePhotoPath, createdAt, ...values } = customer;
  void createdAt;

  return (
    <main className="flex max-w-4xl flex-col gap-8 p-4">
      <div className="flex flex-col gap-2">
        <Link href="/admin/customers" className="text-sm underline">
          Back to customers
        </Link>
        <PageTitle icon={UserRound} section="customers">
          {customer.firstName} {customer.lastName}
        </PageTitle>
      </div>

      {query.photo === "failed" && (
        <p role="alert" className="text-sm text-destructive">
          The customer was saved, but the photo was not. Please take the photo
          again and press Save changes.
        </p>
      )}

      {query.sale === "failed" && (
        <p role="alert" className="text-sm text-destructive">
          The sale could not be started. Please try again.
        </p>
      )}

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-medium">Sales</h2>
          <Link
            href={`/admin/customers/${customerId}/sales/new`}
            className={cn(buttonVariants(), "btn-primary h-11 gap-2 px-4")}
          >
            <FilePlus2 aria-hidden className="size-4" />
            New sale
          </Link>
        </div>
        {sales.length === 0 ? (
          <EmptyState icon={Receipt} title="No sales yet." />
        ) : (
          <SaleList rows={sales} showCustomer={false} />
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-medium">Details</h2>
        <CustomerForm
          dealerId={dealer.id}
          customerId={customerId}
          initial={values}
          today={todayIn(dealer.timezone)}
          save={saveCustomerAction}
          savePhoto={saveLicencePhotoAction}
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-medium">Licence photo</h2>
        {photoUrl ? (
          <>
            <img
              src={photoUrl}
              alt="Back of the customer's driver's licence"
              width={640}
              height={400}
              className="h-auto w-full max-w-md rounded-lg border bg-muted object-contain"
            />
            <p className="text-sm text-muted-foreground">
              Only your team can see this photo.
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {licencePhotoPath
              ? "The photo could not be shown. Please reload the page."
              : "No photo saved."}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-medium">Delete</h2>
        <CustomerDangerZone
          customerId={customerId}
          hasPhoto={licencePhotoPath !== null}
          finalSales={finalSales}
          removePhoto={deleteLicencePhotoAction}
          remove={deleteCustomerAction}
        />
      </section>
    </main>
  );
}
