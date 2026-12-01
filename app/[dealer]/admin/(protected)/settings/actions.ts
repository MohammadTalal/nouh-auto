"use server";

import { updateTag } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { requireDealerMember } from "@/lib/auth/guards";
import {
  adminGetSettings,
  adminSetAssetPath,
  adminUpdateDealer,
  adminUpdateLeadEmails,
  type AssetColumn,
} from "@/lib/db/admin-settings";
import { isDealerAssetPath } from "@/lib/storage/paths";
import { removeFiles } from "@/lib/storage/server";
import {
  isDealerVideoPath,
  videoRef,
  videoRefPath,
} from "@/lib/storage/video-rules";
import { sessionClient, type SessionClient } from "@/lib/supabase/session";
import { currentDealerSlug } from "@/lib/tenant/current";
import { themeSchema } from "@/lib/validation/dealer-settings";
import { FORM_PARSERS } from "@/lib/validation/forms";

export type SettingsKind =
  "profile" | "hours" | "branding" | "home" | "features" | "leadEmails";

const TRY_AGAIN = "Could not save. Please try again.";
const ASSET_COLUMNS: Record<"logo" | "favicon" | "hero", AssetColumn> = {
  logo: "logo_path",
  favicon: "favicon_path",
  hero: "hero_image_path",
};

// the dealer's stored theme, with defaults for anything missing
async function currentTheme(supabase: SessionClient, dealerId: string) {
  const settings = await adminGetSettings(supabase, dealerId);
  return (
    themeSchema.safeParse(settings?.dealer.theme).data ?? themeSchema.parse({})
  );
}

// saves one settings tab and refreshes the public site
export async function saveSettingsAction(
  kind: SettingsKind,
  formData: FormData,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const supabase = await sessionClient();
  let saved = false;

  if (kind === "profile") {
    const parsed = FORM_PARSERS.profile(formData);
    if (!parsed.ok) return parsed;
    const value = parsed.data;
    saved = await adminUpdateDealer(supabase, dealer.id, {
      name: value.name,
      legal_name: value.legalName ?? null,
      phone: value.phone ?? null,
      email: value.email ?? null,
      address_line: value.addressLine ?? null,
      city: value.city ?? null,
      province: value.province ?? null,
      postal_code: value.postalCode ?? null,
      registration_note: value.registrationNote ?? null,
      map_embed_url: value.mapEmbedUrl ?? null,
      socials: value.socials,
    });
  } else if (kind === "hours") {
    const parsed = FORM_PARSERS.hours(formData);
    if (!parsed.ok) return parsed;
    saved = await adminUpdateDealer(supabase, dealer.id, {
      hours: parsed.data,
    });
  } else if (kind === "branding") {
    const parsed = FORM_PARSERS.branding(formData);
    if (!parsed.ok) return parsed;
    // the highlights are saved from the Home page tab; keep them
    const current = await currentTheme(supabase, dealer.id);
    saved = await adminUpdateDealer(supabase, dealer.id, {
      theme: { ...parsed.data, highlights: current.highlights },
    });
  } else if (kind === "home") {
    const parsed = FORM_PARSERS.home(formData);
    if (!parsed.ok) return parsed;
    const value = parsed.data;
    // an uploaded video must be one of this dealer's own files
    const uploaded = videoRefPath(value.heroVideoUrl);
    if (uploaded && !isDealerVideoPath(uploaded, dealer.id)) {
      return { ok: false, error: TRY_AGAIN };
    }
    saved = await adminUpdateDealer(supabase, dealer.id, {
      hero_headline: value.heroHeadline ?? null,
      hero_subheadline: value.heroSubheadline ?? null,
      hero_video_url: value.heroVideoUrl ?? null,
      about_blurb: value.aboutBlurb ?? null,
      home_sections: value.homeSections,
      theme: {
        ...(await currentTheme(supabase, dealer.id)),
        highlights: value.highlights,
      },
    });
  } else if (kind === "features") {
    const parsed = FORM_PARSERS.features(formData);
    if (!parsed.ok) return parsed;
    const value = parsed.data;
    saved = await adminUpdateDealer(supabase, dealer.id, {
      features: value.features,
      financing_url: value.financingUrl ?? null,
      tax_rate_bps: value.taxRateBps,
      default_interest_rate_bps: value.defaultInterestRateBps,
      default_term_months: value.defaultTermMonths,
      price_disclaimer: value.priceDisclaimer,
    });
  } else if (kind === "leadEmails") {
    const parsed = FORM_PARSERS.leadEmails(formData);
    if (!parsed.ok) return parsed;
    saved = await adminUpdateLeadEmails(supabase, dealer.id, parsed.data);
  }

  if (!saved) return { ok: false, error: TRY_AGAIN };
  updateTag(`dealer:${dealer.id}`);
  return { ok: true };
}

// records a logo, favicon or hero image the browser just uploaded, or clears it
export async function saveAssetAction(
  kind: "logo" | "favicon" | "hero",
  path: string | null,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  if (!(kind in ASSET_COLUMNS)) return { ok: false, error: TRY_AGAIN };
  if (path !== null && !isDealerAssetPath(path, dealer.id, kind)) {
    return { ok: false, error: TRY_AGAIN };
  }

  const supabase = await sessionClient();
  const result = await adminSetAssetPath(
    supabase,
    dealer.id,
    ASSET_COLUMNS[kind],
    path,
  );
  if (!result.ok) return { ok: false, error: TRY_AGAIN };
  if (result.previous && result.previous !== path) {
    await removeFiles(supabase, "dealer-assets", [result.previous]);
  }

  updateTag(`dealer:${dealer.id}`);
  return { ok: true };
}

// deletes one of the dealer's uploaded videos; the home page stops using it
export async function deleteHeroVideoAction(
  path: string,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  if (!isDealerVideoPath(path, dealer.id)) {
    return { ok: false, error: TRY_AGAIN };
  }

  const supabase = await sessionClient();
  await removeFiles(supabase, "dealer-videos", [path]);
  const settings = await adminGetSettings(supabase, dealer.id);
  if (settings?.dealer.hero_video_url === videoRef(path)) {
    await adminUpdateDealer(supabase, dealer.id, { hero_video_url: null });
  }

  updateTag(`dealer:${dealer.id}`);
  return { ok: true };
}
