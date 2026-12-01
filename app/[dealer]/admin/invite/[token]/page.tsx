import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AcceptInviteForm } from "@/components/admin/AcceptInviteForm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { hashInviteToken, isInviteToken } from "@/lib/auth/invite-token";
import { getDealerBySlug } from "@/lib/db/dealers";
import { lookupInvite } from "@/lib/db/invites";
import { acceptInvite } from "../../actions";

// the secret is in the address, so it must not travel on to another site
export const metadata: Metadata = { referrer: "no-referrer" };

// Where an invitation link lands. It is reached without signing in, so it shows
// nothing but the dealer's name and the invited email, and only for a link that still works.
export default async function InvitePage({
  params,
}: PageProps<"/[dealer]/admin/invite/[token]">) {
  const { dealer: slug, token } = await params;
  const dealer = await getDealerBySlug(slug);
  if (!dealer) notFound();

  const invite = isInviteToken(token)
    ? await lookupInvite(hashInviteToken(token))
    : null;
  const valid = invite !== null && invite.dealerId === dealer.id;

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            {valid ? `Join ${dealer.name}` : "This invitation does not work"}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {valid ? (
            <>
              <p className="text-sm text-muted-foreground">
                You were invited to manage this dealership&apos;s website.
                Choose a password to finish.
              </p>
              <AcceptInviteForm
                token={token}
                email={invite.email}
                action={acceptInvite}
              />
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                The link was already used, was withdrawn, or is more than a week
                old. Ask the person who invited you to send a new one.
              </p>
              <Link
                href="/admin/login"
                className="flex min-h-11 items-center text-sm underline"
              >
                Go to sign in
              </Link>
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
