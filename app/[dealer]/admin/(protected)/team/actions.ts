"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import type { ActionResult } from "@/lib/action-result";
import { requireDealerMember } from "@/lib/auth/guards";
import {
  createInviteToken,
  INVITE_DAYS,
  MAX_OPEN_INVITES,
} from "@/lib/auth/invite-token";
import {
  adminCreateInvite,
  adminDeleteInvite,
  adminListInvites,
  adminListTeam,
  adminRemoveMember,
} from "@/lib/db/invites";
import type { DealerPublic } from "@/lib/db/models";
import { sendEmail } from "@/lib/email/send";
import { inviteEmail } from "@/lib/email/templates";
import { dealerOrigin } from "@/lib/seo/meta";
import { sessionClient } from "@/lib/supabase/session";
import { currentDealerSlug } from "@/lib/tenant/current";
import { normalizeHost } from "@/lib/tenant/host";
import { lookupHost } from "@/lib/tenant/lookup";
import { inviteSchema } from "@/lib/validation/auth";

export type InviteSent = { email: string; link: string; emailed: boolean };

// The address the link should open on. The request's own host is used only when
// it really is this dealer's; a made-up Host header must never reach an email.
async function linkOrigin(dealer: DealerPublic): Promise<string | null> {
  const host = ((await headers()).get("host") ?? "").trim().toLowerCase();
  // the lookup knows hosts without a port; the link keeps the port (local testing)
  const known = await lookupHost(normalizeHost(host));
  const fallback = !known && process.env.DEFAULT_DEALER_SLUG === dealer.slug;
  if (host && (known?.slug === dealer.slug || fallback)) {
    const local = host.startsWith("localhost") || host.includes(".localhost");
    return `${local ? "http" : "https"}://${host}`;
  }
  return dealerOrigin(dealer);
}

// makes an invitation, emails its link, and hands the link back to copy
export async function inviteMemberAction(
  _previous: ActionResult<InviteSent> | null,
  formData: FormData,
): Promise<ActionResult<InviteSent>> {
  const { dealer, userId } = await requireDealerMember(
    await currentDealerSlug(),
  );
  const parsed = inviteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }
  const email = parsed.data.email;

  const supabase = await sessionClient();
  const [team, invites] = await Promise.all([
    adminListTeam(supabase, dealer.id),
    adminListInvites(supabase, dealer.id),
  ]);
  if (team.some((member) => member.email.toLowerCase() === email)) {
    return { ok: false, error: "That person is already on your team." };
  }
  const others = invites.filter((invite) => invite.email !== email);
  if (others.length >= MAX_OPEN_INVITES) {
    return {
      ok: false,
      error: "Too many open invitations. Withdraw one first.",
    };
  }

  const origin = await linkOrigin(dealer);
  if (!origin) return { ok: false, error: "Could not make the link." };
  const { token, hash } = createInviteToken();
  const saved = await adminCreateInvite(supabase, {
    dealerId: dealer.id,
    email,
    tokenHash: hash,
    invitedBy: userId,
    expiresAt: new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000),
  });
  if (!saved) return { ok: false, error: "Could not save. Please try again." };

  const link = `${origin}/admin/invite/${token}`;
  let emailed = true;
  try {
    await sendEmail({
      ...inviteEmail(dealer.name, link, INVITE_DAYS),
      fromName: dealer.name,
      to: [email],
    });
  } catch (cause) {
    emailed = false;
    const reason = cause instanceof Error ? cause.message : "unknown";
    console.error(`Invite for dealer ${dealer.id}: email failed: ${reason}`);
  }
  return { ok: true, data: { email, link, emailed } };
}

// withdraws an invitation that was not used yet
export async function withdrawInviteAction(inviteId: string): Promise<void> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  await adminDeleteInvite(await sessionClient(), dealer.id, inviteId);
  refresh();
}

// takes a staff member off the team; they can no longer sign in to this dealer
export async function removeMemberAction(memberId: string): Promise<void> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  await adminRemoveMember(await sessionClient(), dealer.id, memberId);
  refresh();
}
