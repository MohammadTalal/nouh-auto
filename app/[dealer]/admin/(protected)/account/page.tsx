import { PageTitle } from "@/components/admin/AdminParts";
import { UserRound } from "lucide-react";
import { ChangePasswordForm } from "@/components/admin/ChangePasswordForm";
import { MyProfileForm } from "@/components/admin/MyProfileForm";
import { requireDealerMember } from "@/lib/auth/guards";
import { adminGetMyProfile } from "@/lib/db/members";
import { sessionClient } from "@/lib/supabase/session";
import { changePassword, saveMyProfile } from "../../actions";

// the signed-in person's own details: what prints for them, and their password
export default async function AdminAccountPage({
  params,
}: PageProps<"/[dealer]/admin/account">) {
  const { dealer: slug } = await params;
  const { dealer, userId } = await requireDealerMember(slug);
  const profile = await adminGetMyProfile(
    await sessionClient(),
    dealer.id,
    userId,
  );

  return (
    <main className="flex flex-col gap-8 p-4">
      <PageTitle icon={UserRound} section="settings">
        My profile
      </PageTitle>
      <section className="flex flex-col gap-3">
        <h2 className="font-medium">Name on sales contracts</h2>
        <MyProfileForm
          fullName={profile.fullName}
          registrationNumber={profile.registrationNumber}
          action={saveMyProfile}
        />
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-medium">Password</h2>
        <p className="text-sm text-muted-foreground">
          If you were given a temporary password, change it here.
        </p>
        <ChangePasswordForm action={changePassword} />
      </section>
    </main>
  );
}
