import "server-only";
import { publicClient } from "@/lib/supabase/public";
import { serviceClient } from "@/lib/supabase/service";
import type { SessionClient } from "@/lib/supabase/session";
import type { DealerRole } from "./models";

export type TeamMember = {
  userId: string;
  email: string;
  role: DealerRole;
  joinedAt: string;
  // what prints for this person on a sales contract
  fullName: string;
  registrationNumber: string;
};

export type OpenInvite = {
  id: string;
  email: string;
  createdAt: string;
  expiresAt: string;
  // past its last day; it stays listed so it can be sent again or withdrawn
  expired: boolean;
};

// everyone who can sign in to this dealer's admin, oldest first
export async function adminListTeam(
  supabase: SessionClient,
  dealerId: string,
): Promise<TeamMember[]> {
  const { data } = await supabase.rpc("dealer_team", {
    target_dealer: dealerId,
  });
  return (data ?? []).map((row) => ({
    userId: row.user_id,
    email: row.email,
    role: row.role,
    joinedAt: row.joined_at,
    fullName: row.full_name ?? "",
    registrationNumber: row.registration_number ?? "",
  }));
}

// invitations that were sent and not used yet, newest first
export async function adminListInvites(
  supabase: SessionClient,
  dealerId: string,
): Promise<OpenInvite[]> {
  const { data } = await supabase
    .from("dealer_invites")
    .select("id, email, created_at, expires_at")
    .eq("dealer_id", dealerId)
    .is("accepted_at", null)
    .order("created_at", { ascending: false });
  return (data ?? []).map((row) => ({
    id: row.id,
    email: row.email,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    expired: new Date(row.expires_at).getTime() < Date.now(),
  }));
}

// stores a new invitation; an older open one for the same email is replaced
export async function adminCreateInvite(
  supabase: SessionClient,
  invite: {
    dealerId: string;
    email: string;
    tokenHash: string;
    invitedBy: string;
    expiresAt: Date;
  },
): Promise<boolean> {
  await supabase
    .from("dealer_invites")
    .delete()
    .eq("dealer_id", invite.dealerId)
    .eq("email", invite.email)
    .is("accepted_at", null);
  const { data } = await supabase
    .from("dealer_invites")
    .insert({
      dealer_id: invite.dealerId,
      email: invite.email,
      token_hash: invite.tokenHash,
      invited_by: invite.invitedBy,
      expires_at: invite.expiresAt.toISOString(),
    })
    .select("id");
  return (data?.length ?? 0) === 1;
}

export async function adminDeleteInvite(
  supabase: SessionClient,
  dealerId: string,
  inviteId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("dealer_invites")
    .delete()
    .eq("dealer_id", dealerId)
    .eq("id", inviteId)
    .select("id");
  return (data?.length ?? 0) === 1;
}

// takes a staff member off the team; the database refuses owners and yourself
export async function adminRemoveMember(
  supabase: SessionClient,
  dealerId: string,
  userId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("dealer_users")
    .delete()
    .eq("dealer_id", dealerId)
    .eq("user_id", userId)
    .select("user_id");
  return (data?.length ?? 0) === 1;
}

// the dealer and email of an invitation that is still open, for the page that accepts it
export async function lookupInvite(
  tokenHash: string,
): Promise<{ dealerId: string; email: string } | null> {
  const { data } = await publicClient().rpc("invite_lookup", {
    secret_hash: tokenHash,
  });
  const row = data?.[0];
  return row ? { dealerId: row.dealer_id, email: row.email } : null;
}

export type AcceptResult =
  | { ok: true; email: string }
  | { ok: false; reason: "invalid" | "existing" | "failed" };

// Uses the invitation: makes the account (or checks the one that exists) and
// adds it to the dealer as staff. Runs with the secret key (CLAUDE.md rule 6):
// the invited person has no account yet, and public sign-up is switched off.
export async function redeemInvite(input: {
  dealerId: string;
  tokenHash: string;
  password: string;
}): Promise<AcceptResult> {
  const service = serviceClient();
  const { data: invite } = await service
    .from("dealer_invites")
    .select("id, email")
    .eq("token_hash", input.tokenHash)
    .eq("dealer_id", input.dealerId)
    .is("accepted_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (!invite) return { ok: false, reason: "invalid" };

  let userId: string;
  const created = await service.auth.admin.createUser({
    email: invite.email,
    password: input.password,
    email_confirm: true,
  });
  if (created.data.user) {
    userId = created.data.user.id;
  } else if (created.error?.code === "email_exists") {
    // The email already has an account. An invitation never changes a
    // password, or whoever holds the link could take that account over: the
    // person must prove it is theirs with the password it already has.
    const check = await publicClient().auth.signInWithPassword({
      email: invite.email,
      password: input.password,
    });
    if (check.error || !check.data.user) {
      return { ok: false, reason: "existing" };
    }
    userId = check.data.user.id;
  } else {
    return { ok: false, reason: "failed" };
  }

  // an invitation works once
  const { data: claimed } = await service
    .from("dealer_invites")
    .update({ accepted_at: new Date().toISOString() })
    .eq("id", invite.id)
    .is("accepted_at", null)
    .select("id");
  if ((claimed?.length ?? 0) !== 1) return { ok: false, reason: "invalid" };

  const joined = await service
    .from("dealer_users")
    .upsert(
      { dealer_id: input.dealerId, user_id: userId, role: "staff" },
      { onConflict: "dealer_id,user_id", ignoreDuplicates: true },
    );
  if (joined.error) return { ok: false, reason: "failed" };
  return { ok: true, email: invite.email };
}
