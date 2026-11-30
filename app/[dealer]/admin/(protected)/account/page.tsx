import { ChangePasswordForm } from "@/components/admin/ChangePasswordForm";
import { requireDealerMember } from "@/lib/auth/guards";
import { changePassword } from "../../actions";

export default async function AdminAccountPage({
  params,
}: PageProps<"/[dealer]/admin/account">) {
  const { dealer: slug } = await params;
  await requireDealerMember(slug);

  return (
    <main className="flex flex-col gap-4 p-4">
      <h1 className="text-xl font-semibold">Your account</h1>
      <p className="text-sm text-muted-foreground">
        If you were given a temporary password, change it here.
      </p>
      <ChangePasswordForm action={changePassword} />
    </main>
  );
}
