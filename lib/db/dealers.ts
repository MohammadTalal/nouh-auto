import { cacheLife, cacheTag } from "next/cache";
import { publicFileUrl } from "@/lib/storage/urls";
import { publicClient } from "@/lib/supabase/public";
import { parseDealerSettings } from "@/lib/validation/dealer-settings";
import type { DealerPublic } from "./models";

// loads an active dealer by slug; cached and tagged with the dealer id
export async function getDealerBySlug(
  slug: string,
): Promise<DealerPublic | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(`dealer-slug:${slug}`);

  const { data: row, error } = await publicClient()
    .from("dealers")
    .select("*, dealer_domains(hostname, is_primary)")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`getDealerBySlug failed: ${error.message}`);
  if (!row) return null;

  cacheTag(`dealer:${row.id}`);
  const primary = row.dealer_domains.find((domain) => domain.is_primary);

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    phone: row.phone,
    email: row.email,
    addressLine: row.address_line,
    city: row.city,
    province: row.province,
    postalCode: row.postal_code,
    mapEmbedUrl: row.map_embed_url,
    timezone: row.timezone,
    logoUrl: publicFileUrl("dealer-assets", row.logo_path),
    faviconUrl: publicFileUrl("dealer-assets", row.favicon_path),
    heroImageUrl: publicFileUrl("dealer-assets", row.hero_image_path),
    heroVideoUrl: row.hero_video_url,
    heroHeadline: row.hero_headline,
    heroSubheadline: row.hero_subheadline,
    aboutBlurb: row.about_blurb,
    registrationNote: row.registration_note,
    ...parseDealerSettings(row),
    financingUrl: row.financing_url,
    taxRateBps: row.tax_rate_bps,
    defaultInterestRateBps: row.default_interest_rate_bps,
    defaultTermMonths: row.default_term_months,
    priceDisclaimer: row.price_disclaimer,
    primaryHostname: primary?.hostname ?? "",
  };
}
