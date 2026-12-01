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

export type StaffProfile = {
  fullName: string | null;
  registrationNumber: string | null;
};

// the signed-in user's printed name and registration number at this dealer
export async function adminGetMyProfile(
  supabase: SessionClient,
  dealerId: string,
  userId: string,
): Promise<StaffProfile> {
  const { data } = await supabase
    .from("dealer_users")
    .select("full_name, registration_number")
    .eq("dealer_id", dealerId)
    .eq("user_id", userId)
    .maybeSingle();
  return {
    fullName: data?.full_name ?? null,
    registrationNumber: data?.registration_number ?? null,
  };
}

// the database lets a user change these two values on their own row only
export async function adminUpdateMyProfile(
  supabase: SessionClient,
  dealerId: string,
  userId: string,
  profile: StaffProfile,
): Promise<boolean> {
  const { data } = await supabase
    .from("dealer_users")
    .update({
      full_name: profile.fullName,
      registration_number: profile.registrationNumber,
    })
    .eq("dealer_id", dealerId)
    .eq("user_id", userId)
    .select("user_id");
  return (data?.length ?? 0) === 1;
}
