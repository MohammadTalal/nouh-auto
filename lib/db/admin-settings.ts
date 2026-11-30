import type { SessionClient } from "@/lib/supabase/session";
import type { Database } from "./types";

export type DealerRow = Database["public"]["Tables"]["dealers"]["Row"];
type DealerUpdate = Database["public"]["Tables"]["dealers"]["Update"];
export type AssetColumn = "logo_path" | "favicon_path" | "hero_image_path";

// the dealer's own row plus the private lead emails, for the settings screens
export async function adminGetSettings(
  supabase: SessionClient,
  dealerId: string,
): Promise<{ dealer: DealerRow; leadEmails: string[] } | null> {
  const [{ data: dealer }, { data: secret }] = await Promise.all([
    supabase.from("dealers").select("*").eq("id", dealerId).maybeSingle(),
    supabase
      .from("dealer_private")
      .select("lead_emails")
      .eq("dealer_id", dealerId)
      .maybeSingle(),
  ]);
  if (!dealer) return null;
  return { dealer, leadEmails: secret?.lead_emails ?? [] };
}

// saves settings columns; slug and is_active are blocked by a database trigger
export async function adminUpdateDealer(
  supabase: SessionClient,
  dealerId: string,
  columns: Omit<DealerUpdate, "id" | "slug" | "is_active">,
): Promise<boolean> {
  const { data } = await supabase
    .from("dealers")
    .update(columns)
    .eq("id", dealerId)
    .select("id");
  return (data?.length ?? 0) === 1;
}

export async function adminUpdateLeadEmails(
  supabase: SessionClient,
  dealerId: string,
  emails: string[],
): Promise<boolean> {
  const { data } = await supabase
    .from("dealer_private")
    .update({ lead_emails: emails })
    .eq("dealer_id", dealerId)
    .select("dealer_id");
  return (data?.length ?? 0) === 1;
}

// sets or clears one asset path and returns the path it replaced
export async function adminSetAssetPath(
  supabase: SessionClient,
  dealerId: string,
  column: AssetColumn,
  path: string | null,
): Promise<{ ok: boolean; previous: string | null }> {
  const { data: current } = await supabase
    .from("dealers")
    .select("logo_path, favicon_path, hero_image_path")
    .eq("id", dealerId)
    .maybeSingle();
  if (!current) return { ok: false, previous: null };

  const ok = await adminUpdateDealer(supabase, dealerId, { [column]: path });
  return { ok, previous: current[column] };
}
