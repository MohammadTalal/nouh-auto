import { publicClient } from "@/lib/supabase/public";
import type { HostMatch } from "./models";

// finds the active dealer for a hostname; not cached here, proxy.ts caches it
export async function getDealerByHostname(
  hostname: string,
): Promise<HostMatch | null> {
  const supabase = publicClient();
  const { data: domain, error } = await supabase
    .from("dealer_domains")
    .select("dealer_id, is_primary, dealers!inner(slug)")
    .eq("hostname", hostname)
    .maybeSingle();
  if (error) throw new Error(`getDealerByHostname failed: ${error.message}`);
  if (!domain) return null;

  const slug = domain.dealers.slug;
  if (domain.is_primary) {
    return { slug, isPrimary: true, primaryHostname: hostname };
  }

  const { data: primary } = await supabase
    .from("dealer_domains")
    .select("hostname")
    .eq("dealer_id", domain.dealer_id)
    .eq("is_primary", true)
    .maybeSingle();
  return { slug, isPrimary: false, primaryHostname: primary?.hostname ?? null };
}
