import { PageTitle } from "@/components/admin/AdminParts";
import { Users } from "lucide-react";
import { InviteForm } from "@/components/admin/InviteForm";
import { Button } from "@/components/ui/button";
import { requireDealerMember } from "@/lib/auth/guards";
import { INVITE_DAYS } from "@/lib/auth/invite-token";
import { adminListInvites, adminListTeam } from "@/lib/db/invites";
import { sessionClient } from "@/lib/supabase/session";
import {
  inviteMemberAction,
  removeMemberAction,
  withdrawInviteAction,
} from "./actions";

const day = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { dateStyle: "medium" }).format(
    new Date(iso),
  );

// who can sign in to this dealer's admin, and invitations for more people
export default async function AdminTeamPage({
  params,
}: PageProps<"/[dealer]/admin/team">) {
  const { dealer: slug } = await params;
  const { dealer, userId } = await requireDealerMember(slug);
  const supabase = await sessionClient();
  const [team, invites] = await Promise.all([
    adminListTeam(supabase, dealer.id),
    adminListInvites(supabase, dealer.id),
  ]);

  return (
    <main className="flex max-w-3xl flex-col gap-8 p-4">
      <PageTitle icon={Users} section="settings">
        Team
      </PageTitle>

      <section className="flex flex-col gap-3">
        <h2 className="font-medium">Invite someone</h2>
        <p className="text-sm text-muted-foreground">
          They get a private link, choose a password and can then use this admin
          like you do. The link works once, for {INVITE_DAYS} days.
        </p>
        <InviteForm action={inviteMemberAction} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-medium">People with access</h2>
        <ul className="flex flex-col divide-y rounded-lg border">
          {team.map((member) => (
            <li
              key={member.userId}
              className="flex flex-wrap items-center justify-between gap-3 p-3"
            >
              <div className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{member.email}</span>
                <span className="text-sm text-muted-foreground">
                  {member.role === "owner" ? "Owner" : "Staff"}
                  {member.userId === userId && " · you"}
                  {" · since "}
                  {day(member.joinedAt)}
                </span>
              </div>
              {member.role === "staff" && member.userId !== userId && (
                <form action={removeMemberAction.bind(null, member.userId)}>
                  <Button
                    type="submit"
                    variant="destructive"
                    className="h-11 px-3"
                    aria-label={`Remove ${member.email}`}
                  >
                    Remove
                  </Button>
                </form>
              )}
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">
          An owner cannot be removed here, and you cannot remove yourself.
        </p>
      </section>

      {invites.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-medium">Invitations not used yet</h2>
          <ul className="flex flex-col divide-y rounded-lg border">
            {invites.map((invite) => {
              const expired = invite.expired;
              return (
                <li
                  key={invite.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3"
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{invite.email}</span>
                    <span className="text-sm text-muted-foreground">
                      {expired
                        ? "Expired. Invite them again for a new link."
                        : `Sent ${day(invite.createdAt)} · works until ${day(invite.expiresAt)}`}
                    </span>
                  </div>
                  <form action={withdrawInviteAction.bind(null, invite.id)}>
                    <Button
                      type="submit"
                      variant="outline"
                      className="h-11 px-3"
                      aria-label={`Withdraw the invitation for ${invite.email}`}
                    >
                      Withdraw
                    </Button>
                  </form>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
