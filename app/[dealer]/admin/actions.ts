"use server";

import { redirect } from "next/navigation";
import type { ActionResult } from "@/lib/action-result";
import { getDealerBySlug } from "@/lib/db/dealers";
import { adminGetDealerRole } from "@/lib/db/members";
import { sessionClient } from "@/lib/supabase/session";
import { currentDealerSlug } from "@/lib/tenant/current";
import { requireDealerMember } from "@/lib/auth/guards";
import {
  changePasswordSchema,
  loginSchema,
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
