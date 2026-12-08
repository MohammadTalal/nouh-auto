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
import { changedBlocks } from "@/lib/sales/contract-text";
import { removeFiles } from "@/lib/storage/server";
import { slidePhotoPath, slidePhotoRef } from "@/lib/storage/slides";
import {
  isDealerVideoPath,
  videoRef,
  videoRefPath,
} from "@/lib/storage/video-rules";
import { sessionClient, type SessionClient } from "@/lib/supabase/session";
import { currentDealerSlug } from "@/lib/tenant/current";
import { resolveAbout } from "@/lib/site/about";
import {
  MAX_FOOTER_BADGES,
  parseDealerSettings,
  themeSchema,
  type HomeSections,
} from "@/lib/validation/dealer-settings";
import { FORM_PARSERS } from "@/lib/validation/forms";

export type SettingsKind =
  | "profile"
  | "hours"
  | "branding"
  | "home"
  | "features"
  | "leadEmails"
  | "contract"
  // a page of its own, with no Save button
  | "integrations";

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

// the stored home sections and theme, read together
async function currentHome(supabase: SessionClient, dealerId: string) {
  const settings = await adminGetSettings(supabase, dealerId);
  return settings ? parseDealerSettings(settings.dealer) : null;
}

// puts the About picture into the About entry of the home sections
const withAboutPhoto = (
  sections: HomeSections,
  about: ReturnType<typeof resolveAbout>,
  photo: string | undefined,
): HomeSections =>
  sections.map((section) =>
    section.key === "about"
      ? { ...section, about: { ...about, photo } }
      : section,
  );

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
      fax: value.fax ?? null,
      tax_id: value.taxId ?? null,
      dealer_registration_number: value.dealerRegistrationNumber ?? null,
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
    // the highlights, the slideshow and the history badge are saved elsewhere; keep them
    const current = await currentTheme(supabase, dealer.id);
    saved = await adminUpdateDealer(supabase, dealer.id, {
      theme: {
        ...parsed.data,
        highlights: current.highlights,
        historyBadge: current.historyBadge,
        aboutPhoto: current.aboutPhoto,
        footerBadges: current.footerBadges,
        heroSlides: current.heroSlides,
        heroSlideSeconds: current.heroSlideSeconds,
      },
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
    // and so must every own photo or video in the slideshow
    const foreign = (value.heroSlides ?? []).some((ref) => {
      const photo = slidePhotoPath(ref);
      const clip = videoRefPath(ref);
      return (
        (photo !== null && !isDealerAssetPath(photo, dealer.id, "slide")) ||
        (clip !== null && !isDealerVideoPath(clip, dealer.id))
      );
    });
    if (foreign) return { ok: false, error: TRY_AGAIN };
    // the About picture is saved on its own; keep the one on file
    const stored = await currentHome(supabase, dealer.id);
    if (!stored) return { ok: false, error: TRY_AGAIN };
    const photo = resolveAbout(stored.homeSections, stored.theme).photo;
    const kept = stored.homeSections.find((one) => one.key === "about")?.about;
    const homeSections = value.homeSections.map((section) =>
      section.key !== "about"
        ? section
        : {
            ...section,
            about: section.about ? { ...section.about, photo } : kept,
          },
    );
    saved = await adminUpdateDealer(supabase, dealer.id, {
      hero_headline: value.heroHeadline ?? null,
      hero_subheadline: value.heroSubheadline ?? null,
      hero_video_url: value.heroVideoUrl ?? null,
      about_blurb: value.aboutBlurb ?? null,
      home_sections: homeSections,
      theme: {
        ...stored.theme,
        highlights: value.highlights,
        heroSlides: value.heroSlides,
        heroSlideSeconds: value.heroSlideSeconds,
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
  } else if (kind === "contract") {
    // the fixed paragraphs of the sales contract; only changed ones are stored
    const parsed = FORM_PARSERS.contract(formData);
    if (!parsed.ok) return parsed;
    saved = await adminUpdateDealer(supabase, dealer.id, {
      contract_text: changedBlocks(parsed.data),
    });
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

// deletes one of the dealer's slideshow photos and takes it out of the slideshow
export async function deleteHeroSlideAction(
  path: string,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  if (!isDealerAssetPath(path, dealer.id, "slide")) {
    return { ok: false, error: TRY_AGAIN };
  }

  const supabase = await sessionClient();
  await removeFiles(supabase, "dealer-assets", [path]);
  const theme = await currentTheme(supabase, dealer.id);
  const remaining = (theme.heroSlides ?? []).filter(
    (ref) => ref !== slidePhotoRef(path),
  );
  if (remaining.length !== (theme.heroSlides ?? []).length) {
    await adminUpdateDealer(supabase, dealer.id, {
      theme: {
        ...theme,
        heroSlides: remaining.length > 0 ? remaining : undefined,
      },
    });
  }

  updateTag(`dealer:${dealer.id}`);
  return { ok: true };
}

// records the vehicle history badge the browser just uploaded, or clears it
export async function saveHistoryBadgeAction(
  path: string | null,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  if (path !== null && !isDealerAssetPath(path, dealer.id, "badge")) {
    return { ok: false, error: TRY_AGAIN };
  }

  const supabase = await sessionClient();
  const theme = await currentTheme(supabase, dealer.id);
  const saved = await adminUpdateDealer(supabase, dealer.id, {
    theme: { ...theme, historyBadge: path ?? undefined },
  });
  if (!saved) return { ok: false, error: TRY_AGAIN };
  if (theme.historyBadge && theme.historyBadge !== path) {
    await removeFiles(supabase, "dealer-assets", [theme.historyBadge]);
  }

  updateTag(`dealer:${dealer.id}`);
  return { ok: true };
}

// records the about section's photo, or clears it (SPEC 27.1)
export async function saveAboutPhotoAction(
  path: string | null,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  if (path !== null && !isDealerAssetPath(path, dealer.id, "about")) {
    return { ok: false, error: TRY_AGAIN };
  }

  const supabase = await sessionClient();
  const stored = await currentHome(supabase, dealer.id);
  if (!stored) return { ok: false, error: TRY_AGAIN };
  // kept in the About settings (SPEC 28); the older theme field is cleared
  const about = resolveAbout(stored.homeSections, stored.theme);
  const saved = await adminUpdateDealer(supabase, dealer.id, {
    home_sections: withAboutPhoto(
      stored.homeSections,
      about,
      path ?? undefined,
    ),
    theme: { ...stored.theme, aboutPhoto: undefined },
  });
  if (!saved) return { ok: false, error: TRY_AGAIN };
  const previous = about.photo;
  if (previous && previous !== path) {
    await removeFiles(supabase, "dealer-assets", [previous]);
  }

  updateTag(`dealer:${dealer.id}`);
  return { ok: true };
}

// records a footer badge the browser just uploaded
export async function addFooterBadgeAction(
  path: string,
  name: string,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const label = name.trim().slice(0, 40);
  if (!isDealerAssetPath(path, dealer.id, "seal") || label === "") {
    return { ok: false, error: TRY_AGAIN };
  }

  const supabase = await sessionClient();
  const theme = await currentTheme(supabase, dealer.id);
  const badges = theme.footerBadges ?? [];
  if (badges.length >= MAX_FOOTER_BADGES) {
    await removeFiles(supabase, "dealer-assets", [path]);
    return { ok: false, error: "Remove a badge before adding another." };
  }
  const saved = await adminUpdateDealer(supabase, dealer.id, {
    theme: { ...theme, footerBadges: [...badges, { path, name: label }] },
  });
  if (!saved) return { ok: false, error: TRY_AGAIN };

  updateTag(`dealer:${dealer.id}`);
  return { ok: true };
}

// removes one footer badge and its file
export async function deleteFooterBadgeAction(
  path: string,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  if (!isDealerAssetPath(path, dealer.id, "seal")) {
    return { ok: false, error: TRY_AGAIN };
  }

  const supabase = await sessionClient();
  const theme = await currentTheme(supabase, dealer.id);
  const remaining = (theme.footerBadges ?? []).filter(
    (badge) => badge.path !== path,
  );
  const saved = await adminUpdateDealer(supabase, dealer.id, {
    theme: {
      ...theme,
      footerBadges: remaining.length > 0 ? remaining : undefined,
    },
  });
  if (!saved) return { ok: false, error: TRY_AGAIN };
  await removeFiles(supabase, "dealer-assets", [path]);

  updateTag(`dealer:${dealer.id}`);
  return { ok: true };
}
