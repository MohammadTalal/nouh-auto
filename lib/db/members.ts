import type { SessionClient } from "@/lib/supabase/session";
import type { DealerRole } from "./models";

// returns the user's role at this dealer, or null when they are not a member
export async function adminGetDealerRole(
  supabase: SessionClient,
  dealerId: string,
  userId: string,
): Promise<DealerRole | null> {
  const { data } = await supabase
    .from("dealer_users")
    .select("role")
    .eq("dealer_id", dealerId)
    .eq("user_id", userId)
    .maybeSingle();
  return data?.role ?? null;
}

// true when the user has a row in platform_admins
export async function adminIsPlatformAdmin(
  supabase: SessionClient,
  userId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  return data !== null;
}
