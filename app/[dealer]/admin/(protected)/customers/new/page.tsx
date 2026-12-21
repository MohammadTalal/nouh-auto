import { PageTitle } from "@/components/admin/AdminParts";
import { UserPlus } from "lucide-react";
import Link from "next/link";
import { CustomerForm } from "@/components/admin/CustomerForm";
import { requireDealerMember } from "@/lib/auth/guards";
import { todayIn } from "@/lib/dates";
import { EMPTY_CUSTOMER } from "@/lib/validation/customer";
import { saveCustomerAction, saveLicencePhotoAction } from "../actions";

// a new customer: photo of the back of the licence, then the form to check
export default async function AdminNewCustomerPage({
  params,
  searchParams,
}: PageProps<"/[dealer]/admin/customers/new">) {
  const [{ dealer: slug }, query] = await Promise.all([params, searchParams]);
  // from Create deal: go back there once saved
  const forDeal = query.for === "deal";
  const { dealer } = await requireDealerMember(slug);

  return (
    <main className="flex max-w-4xl flex-col gap-4 p-4">
      <Link
        href={forDeal ? "/admin/sales/new" : "/admin/customers"}
        className="text-sm underline"
      >
        {forDeal ? "Back to the new deal" : "Back to customers"}
      </Link>
      <PageTitle icon={UserPlus} section="customers">
        Add a customer
      </PageTitle>
      <CustomerForm
        dealerId={dealer.id}
        customerId={null}
        initial={EMPTY_CUSTOMER}
        today={todayIn(dealer.timezone)}
        save={saveCustomerAction}
        savePhoto={saveLicencePhotoAction}
        forDeal={forDeal}
      />
    </main>
  );
}
