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
}: PageProps<"/[dealer]/admin/customers/new">) {
  const { dealer: slug } = await params;
  const { dealer } = await requireDealerMember(slug);

  return (
    <main className="flex max-w-4xl flex-col gap-4 p-4">
      <Link href="/admin/customers" className="text-sm underline">
        Back to customers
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
      />
    </main>
  );
}
