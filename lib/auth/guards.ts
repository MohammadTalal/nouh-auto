import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getDealerBySlug } from "@/lib/db/dealers";
import { adminGetDealerRole, adminIsPlatformAdmin } from "@/lib/db/members";
import type { DealerPublic, DealerRole } from "@/lib/db/models";
import { sessionClient } from "@/lib/supabase/session";

// returns the verified user id from the session cookies, or null
async function currentUserId(): Promise<string | null> {
  const supabase = await sessionClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? null;
}

type Member = { userId: string; dealer: DealerPublic; role: DealerRole };

// allows only a logged-in member of this dealer; otherwise goes to the login page
export const requireDealerMember = cache(checkDealerMember);

// runs once per request, however many layouts and pages call the guard
async function checkDealerMember(dealerSlug: string): Promise<Member> {
  const dealer = await getDealerBySlug(dealerSlug);
  if (!dealer) notFound();

  const userId = await currentUserId();
  if (!userId) redirect("/admin/login");

  const role = await adminGetDealerRole(
    await sessionClient(),
    dealer.id,
    userId,
  );
  if (!role) redirect("/admin/login");

  return { userId, dealer, role };
}

// allows only a logged-in platform admin; otherwise goes to the platform login
export async function requirePlatformAdmin(): Promise<{ userId: string }> {
  const userId = await currentUserId();
  if (!userId) redirect("/platform/login");

  const isAdmin = await adminIsPlatformAdmin(await sessionClient(), userId);
  if (!isAdmin) redirect("/platform/login");

  return { userId };
}
