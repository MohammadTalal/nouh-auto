"use server";

import { redirect } from "next/navigation";
import type { ActionResult } from "@/lib/action-result";
import { hashInviteToken } from "@/lib/auth/invite-token";
import { getDealerBySlug } from "@/lib/db/dealers";
import { redeemInvite } from "@/lib/db/invites";
import { adminGetDealerRole, adminUpdateMyProfile } from "@/lib/db/members";
import { sessionClient } from "@/lib/supabase/session";
import { currentDealerSlug } from "@/lib/tenant/current";
import { requireDealerMember } from "@/lib/auth/guards";
import {
  acceptInviteSchema,
  changePasswordSchema,
  loginSchema,
  myProfileSchema,
  resetCompleteSchema,
  resetRequestSchema,
} from "@/lib/validation/auth";

// login, logout and the two reset actions are the login flow itself, so they run without a guard.
const WRONG_LOGIN: ActionResult = {
  ok: false,
  error: "Wrong email or password",
};

// signs in, then requires membership of the dealer on this hostname
export async function login(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return WRONG_LOGIN;

  const dealer = await getDealerBySlug(await currentDealerSlug());
  if (!dealer) return WRONG_LOGIN;

  const supabase = await sessionClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return WRONG_LOGIN;

  const role = await adminGetDealerRole(supabase, dealer.id, data.user.id);
  if (!role) {
    await supabase.auth.signOut();
    return WRONG_LOGIN;
  }
  redirect("/admin/inventory");
}

export async function logout(): Promise<void> {
  const supabase = await sessionClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

// lets a logged-in member replace their password, for example a temporary one
export async function changePassword(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireDealerMember(await currentDealerSlug());
  const parsed = changePasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const supabase = await sessionClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });
  if (error) {
    return { ok: false, error: "Could not save the new password. Try again." };
  }
  return { ok: true };
}

// emails a 6-digit code; the answer is the same whether the email exists or not
export async function requestPasswordReset(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = resetRequestSchema.safeParse(Object.fromEntries(formData));
  if (parsed.success) {
    const supabase = await sessionClient();
    await supabase.auth.resetPasswordForEmail(parsed.data.email);
  }
  return { ok: true };
}

// checks the emailed code and sets the new password
export async function completePasswordReset(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = resetCompleteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const supabase = await sessionClient();
  const { email, token, password } = parsed.data;
  const verified = await supabase.auth.verifyOtp({
    email,
    token,
    type: "recovery",
  });
  if (verified.error) {
    return { ok: false, error: "That code is wrong or has expired." };
  }

  const updated = await supabase.auth.updateUser({ password });
  if (updated.error) {
    return { ok: false, error: "Could not save the new password. Try again." };
  }
  redirect("/admin");
}

const INVITE_ERRORS = {
  invalid:
    "This invitation no longer works. Ask the person who invited you for a new one.",
  existing:
    "This email already has an account. Enter that account's password to join, or reset it from the sign-in page first.",
  failed: "Could not set up your account. Please try again.",
};

// Uses an invitation link: sets up the account, adds it to this dealer and signs
// in. Like login, it is reached before there is a session, so it has no guard;
// the secret in the link is what is checked.
export async function acceptInvite(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = acceptInviteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      ok: false,
      error: issue.path[0] === "token" ? INVITE_ERRORS.invalid : issue.message,
    };
  }
  const dealer = await getDealerBySlug(await currentDealerSlug());
  if (!dealer) return { ok: false, error: INVITE_ERRORS.invalid };

  const { token, password } = parsed.data;
  const result = await redeemInvite({
    dealerId: dealer.id,
    tokenHash: hashInviteToken(token),
    password,
  });
  if (!result.ok) return { ok: false, error: INVITE_ERRORS[result.reason] };

  const supabase = await sessionClient();
  const signedIn = await supabase.auth.signInWithPassword({
    email: result.email,
    password,
  });
  redirect(signedIn.error ? "/admin/login" : "/admin/inventory");
}

// saves the name and registration number that print for this staff member
export async function saveMyProfile(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const { dealer, userId } = await requireDealerMember(
    await currentDealerSlug(),
  );
  const parsed = myProfileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }
  const saved = await adminUpdateMyProfile(
    await sessionClient(),
    dealer.id,
    userId,
    {
      fullName: parsed.data.fullName || null,
      registrationNumber: parsed.data.registrationNumber || null,
    },
  );
  return saved
    ? { ok: true }
    : { ok: false, error: "Could not save. Please try again." };
}
