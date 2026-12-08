import { PageTitle } from "@/components/admin/AdminParts";
import { Settings } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/admin/ActionForm";
import { AssetUploader } from "@/components/admin/AssetUploader";
import { BrandingFields } from "@/components/admin/BrandingFields";
import { ContractTextFields } from "@/components/admin/ContractTextFields";
import { GoogleIntegration } from "@/components/admin/GoogleIntegration";
import { adminGoogleStatus } from "@/lib/db/reviews";
import { googleConfigured } from "@/lib/google/api";
import { readPick } from "@/lib/google/connect";
import {
  disconnectGoogleAction,
  pickGoogleLocationAction,
} from "./google-actions";
import { FooterBadges } from "@/components/admin/FooterBadges";
import { HeroPhotoPicker } from "@/components/admin/HeroPhotoPicker";
import { HeroSlidesEditor } from "@/components/admin/HeroSlidesEditor";
import { HighlightsEditor } from "@/components/admin/HighlightsEditor";
import { HeroVideoPicker } from "@/components/admin/HeroVideoPicker";
import { AreaField, CheckField, TextField } from "@/components/admin/fields";
import { SectionOrder } from "@/components/admin/SectionOrder";
import { requireDealerMember } from "@/lib/auth/guards";
import { adminGetSettings } from "@/lib/db/admin-settings";
import { defaultHighlights } from "@/lib/inventory/highlights";
import { heroVideo } from "@/lib/storage/library";
import { isDealerAssetPath } from "@/lib/storage/paths";
import { listDealerSlides, listDealerVideos } from "@/lib/storage/server";
import { DEFAULT_SLIDE_SECONDS } from "@/lib/storage/slides";
import { publicFileUrl } from "@/lib/storage/urls";
import { resolveContractText } from "@/lib/sales/contract-text";
import { sessionClient } from "@/lib/supabase/session";
import { cn } from "@/lib/utils";
import { parseDealerSettings } from "@/lib/validation/dealer-settings";
import { resolveAbout } from "@/lib/site/about";
import { AboutEditor } from "@/components/admin/AboutEditor";
import { FEATURE_KEYS, SOCIAL_KEYS } from "@/lib/validation/forms";
import {
  addFooterBadgeAction,
  deleteFooterBadgeAction,
  deleteHeroSlideAction,
  deleteHeroVideoAction,
  saveAssetAction,
  saveAboutPhotoAction,
  saveHistoryBadgeAction,
  saveSettingsAction,
  type SettingsKind,
} from "./actions";

const TABS: Array<[SettingsKind, string]> = [
  ["profile", "Profile"],
  ["hours", "Hours"],
  ["branding", "Branding"],
  ["home", "Home page"],
  ["features", "Features"],
  ["leadEmails", "Lead emails"],
  ["contract", "Contract"],
  ["integrations", "Integrations"],
];

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const SOCIAL_LABELS: Record<(typeof SOCIAL_KEYS)[number], string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  youtube: "YouTube",
  x: "X",
  googleBusiness: "Google Business Profile",
};

const FEATURE_LABELS: Record<(typeof FEATURE_KEYS)[number], string> = {
  testDrive: "Book a test drive",
  tradeIn: "Trade-in form",
  calculator: "Payment calculator",
  financing: "Apply for financing button",
  reviews: "Reviews page",
  team: "Our Team page",
  comingSoon: "Coming soon page",
  sold: "Sold cars page",
  about: "About page",
};

const grid = "grid gap-4 sm:grid-cols-2";

export default async function AdminSettingsPage({
  params,
  searchParams,
}: PageProps<"/[dealer]/admin/settings">) {
  const [{ dealer: slug }, query] = await Promise.all([params, searchParams]);
  const { dealer } = await requireDealerMember(slug);
  const settings = await adminGetSettings(await sessionClient(), dealer.id);
  if (!settings) notFound();

  const row = settings.dealer;
  const { theme, hours, socials, features, homeSections } =
    parseDealerSettings(row);
  // the About section's settings and picture (SPEC 28)
  const { photo: aboutPhoto, ...aboutForm } = resolveAbout(homeSections, theme);
  const aboutPhotoUrl =
    aboutPhoto && isDealerAssetPath(aboutPhoto, dealer.id, "about")
      ? publicFileUrl("dealer-assets", aboutPhoto)
      : null;
  const tab = TABS.find(([key]) => key === query.tab)?.[0] ?? "profile";
  const save = saveSettingsAction.bind(null, tab);
  // the dealer's own uploaded background videos, only needed on the Home page tab
  const videos =
    tab === "home"
      ? await listDealerVideos(await sessionClient(), dealer.id)
      : [];
  const slidePhotos =
    tab === "home"
      ? await listDealerSlides(await sessionClient(), dealer.id)
      : [];
  // Google's connection, only needed on the Integrations tab
  const google =
    tab === "integrations"
      ? {
          status: await adminGoogleStatus(await sessionClient(), dealer.id),
          choices: ((await readPick())?.locations ?? []).map(
            ({ location, title }) => ({ location, title }),
          ),
        }
      : null;
  const asset = (kind: "logo" | "favicon" | "hero") =>
    saveAssetAction.bind(null, kind);

  return (
    <main
      className={cn(
        "flex flex-col gap-6 p-4",
        // the branding tab shows its preview beside the choices
        tab === "branding" ? "max-w-[110rem]" : "max-w-3xl",
      )}
    >
      <PageTitle icon={Settings} section="settings">
        Settings
      </PageTitle>
      {/* the tabs stay at the top of a long page; one row, it scrolls sideways on a phone */}
      <nav
        aria-label="Settings"
        className="sticky top-0 z-20 -mx-4 flex h-[61px] shrink-0 items-center gap-1 overflow-x-auto border-b bg-background px-4"
      >
        {TABS.map(([key, label]) => (
          <Link
            key={key}
            href={`/admin/settings?tab=${key}`}
            aria-current={key === tab ? "page" : undefined}
            className={cn(
              "flex min-h-11 shrink-0 items-center rounded-md px-3 text-sm whitespace-nowrap",
              key === tab
                ? "bg-muted font-semibold"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>

      {tab === "profile" && (
        <ActionForm key={tab} stickySave formKey="profile" action={save}>
          <div className={grid}>
            <TextField
              name="name"
              label="Dealership name"
              defaultValue={row.name}
            />
            <TextField
              name="legalName"
              label="Legal name"
              defaultValue={row.legal_name}
            />
            <TextField
              name="phone"
              label="Phone"
              type="tel"
              defaultValue={row.phone}
            />
            <TextField
              name="email"
              label="Public email"
              type="email"
              defaultValue={row.email}
            />
            <TextField
              name="addressLine"
              label="Street address"
              defaultValue={row.address_line}
            />
            <TextField name="city" label="City" defaultValue={row.city} />
            <TextField
              name="province"
              label="Province"
              defaultValue={row.province}
            />
            <TextField
              name="postalCode"
              label="Postal code"
              defaultValue={row.postal_code}
            />
          </div>
          <fieldset className={grid}>
            <legend className="mb-2 font-medium">For the sales contract</legend>
            <TextField
              name="fax"
              label="Fax"
              type="tel"
              defaultValue={row.fax}
            />
            <TextField
              name="taxId"
              label="Tax ID / HST number"
              defaultValue={row.tax_id}
            />
            <TextField
              name="dealerRegistrationNumber"
              label="Dealer registration number"
              defaultValue={row.dealer_registration_number}
            />
          </fieldset>
          <TextField
            name="mapEmbedUrl"
            label="Google Maps embed link"
            defaultValue={row.map_embed_url}
            hint="In Google Maps choose Share, then Embed a map, and copy the link inside src."
          />
          <AreaField
            name="registrationNote"
            label="Registration note (shown in the footer)"
            defaultValue={row.registration_note}
            rows={2}
          />
          <fieldset className={grid}>
            <legend className="mb-2 font-medium">Social links</legend>
            {SOCIAL_KEYS.map((key) => (
              <TextField
                key={key}
                name={`social_${key}`}
                label={SOCIAL_LABELS[key]}
                defaultValue={socials[key]}
                placeholder="https://"
              />
            ))}
          </fieldset>
        </ActionForm>
      )}

      {tab === "hours" && (
        <ActionForm key={tab} stickySave formKey="hours" action={save}>
          {DAYS.map((name, day) => {
            const entry = hours.find((item) => item.day === day);
            return (
              <fieldset
                key={name}
                className="flex flex-wrap items-center gap-3 border-b pb-3"
              >
                <legend className="float-left w-28 font-medium">{name}</legend>
                <label className="flex items-center gap-2 text-sm">
                  Opens
                  <input
                    type="time"
                    name={`open_${day}`}
                    defaultValue={entry?.open ?? ""}
                    className="h-11 rounded-lg border border-input px-2"
                  />
                </label>
                <label className="flex items-center gap-2 text-sm">
                  Closes
                  <input
                    type="time"
                    name={`close_${day}`}
                    defaultValue={entry?.close ?? ""}
                    className="h-11 rounded-lg border border-input px-2"
                  />
                </label>
                <CheckField
                  name={`closed_${day}`}
                  label="Closed"
                  defaultChecked={!entry?.open}
                />
              </fieldset>
            );
          })}
        </ActionForm>
      )}

      {tab === "branding" && (
        <>
          <ActionForm key={tab} stickySave formKey="branding" action={save}>
            <BrandingFields
              theme={theme}
              logoUrl={publicFileUrl("dealer-assets", row.logo_path)}
              heroUrl={
                publicFileUrl("dealer-assets", row.hero_image_path) ??
                heroVideo(row.hero_video_url)?.poster ??
                null
              }
            />
          </ActionForm>
          <AssetUploader
            label="Logo"
            hint="PNG or SVG with a clear background works best."
            kind="logo"
            dealerId={dealer.id}
            currentUrl={publicFileUrl("dealer-assets", row.logo_path)}
            save={asset("logo")}
          />
          <AssetUploader
            label="Favicon"
            hint="The small icon in the browser tab. A square PNG or SVG."
            kind="favicon"
            dealerId={dealer.id}
            currentUrl={publicFileUrl("dealer-assets", row.favicon_path)}
            save={asset("favicon")}
          />
          <AssetUploader
            label="Vehicle history badge"
            hint="The logo your history report provider gives its dealers (CARFAX, for example). On each car page it replaces the “View the vehicle history report” button. Use only artwork you are allowed to use."
            kind="badge"
            dealerId={dealer.id}
            currentUrl={
              theme.historyBadge &&
              isDealerAssetPath(theme.historyBadge, dealer.id, "badge")
                ? publicFileUrl("dealer-assets", theme.historyBadge)
                : null
            }
            save={saveHistoryBadgeAction}
          />
          <FooterBadges
            dealerId={dealer.id}
            badges={(theme.footerBadges ?? []).flatMap((badge) => {
              const url = isDealerAssetPath(badge.path, dealer.id, "seal")
                ? publicFileUrl("dealer-assets", badge.path)
                : null;
              return url ? [{ ...badge, url }] : [];
            })}
            add={addFooterBadgeAction}
            remove={deleteFooterBadgeAction}
          />
        </>
      )}

      {tab === "home" && (
        <>
          <ActionForm key={tab} stickySave formKey="home" action={save}>
            <TextField
              name="heroHeadline"
              label="Headline"
              defaultValue={row.hero_headline}
            />
            <TextField
              name="heroSubheadline"
              label="Line under the headline"
              defaultValue={row.hero_subheadline}
            />
            <HeroVideoPicker
              value={row.hero_video_url}
              dealerId={dealer.id}
              uploads={videos}
              remove={deleteHeroVideoAction}
            />
            <AboutEditor
              initial={aboutForm}
              text={row.about_blurb ?? ""}
              photoUrl={aboutPhotoUrl}
              dealerName={row.name}
              aboutPage={features.about}
              theme={theme}
            />
            <HeroSlidesEditor
              saved={theme.heroSlides ?? []}
              seconds={theme.heroSlideSeconds ?? DEFAULT_SLIDE_SECONDS}
              dealerId={dealer.id}
              photos={slidePhotos}
              videos={videos}
              removePhoto={deleteHeroSlideAction}
            />
            <HighlightsEditor
              saved={theme.highlights ?? null}
              defaults={defaultHighlights({
                features,
                priceDisclaimer: row.price_disclaimer,
              })}
            />
            <SectionOrder sections={homeSections} />
          </ActionForm>
          <AssetUploader
            label="Hero image"
            hint="A wide photo of your lot or showroom."
            kind="hero"
            dealerId={dealer.id}
            currentUrl={publicFileUrl("dealer-assets", row.hero_image_path)}
            save={asset("hero")}
          />
          <HeroPhotoPicker dealerId={dealer.id} save={asset("hero")} />
          <AssetUploader
            label="About section picture"
            hint="Shown beside or behind your About text; pick where in the About section above. A wide photo works best."
            kind="about"
            dealerId={dealer.id}
            currentUrl={aboutPhotoUrl}
            save={saveAboutPhotoAction}
          />
        </>
      )}

      {tab === "features" && (
        <ActionForm key={tab} stickySave formKey="features" action={save}>
          <fieldset className="grid sm:grid-cols-2">
            <legend className="mb-2 font-medium">
              Pages and buttons to show on the site
            </legend>
            {FEATURE_KEYS.map((key) => (
              <CheckField
                key={key}
                name={`feature_${key}`}
                label={FEATURE_LABELS[key]}
                defaultChecked={features[key]}
              />
            ))}
          </fieldset>
          <TextField
            name="financingUrl"
            label="Your financing application link"
            defaultValue={row.financing_url}
            placeholder="https://"
            hint="Leave empty to send shoppers to your contact page."
          />
          <div className={grid}>
            <TextField
              name="taxRate"
              label="Tax rate (%)"
              inputMode="decimal"
              defaultValue={row.tax_rate_bps / 100}
            />
            <TextField
              name="interestRate"
              label="Calculator interest rate (%)"
              inputMode="decimal"
              defaultValue={row.default_interest_rate_bps / 100}
            />
            <TextField
              name="termMonths"
              label="Calculator term (months)"
              inputMode="numeric"
              defaultValue={row.default_term_months}
            />
          </div>
          <TextField
            name="priceDisclaimer"
            label="Text under every price"
            defaultValue={row.price_disclaimer}
            hint="Prices must include every fee. Only HST and licensing may be added."
          />
        </ActionForm>
      )}

      {tab === "leadEmails" && (
        <ActionForm key={tab} stickySave formKey="leadEmails" action={save}>
          <AreaField
            name="leadEmails"
            label="Emails that receive new leads"
            defaultValue={settings.leadEmails.join("\n")}
            hint="One per line. Shoppers never see these."
          />
        </ActionForm>
      )}

      {tab === "contract" && (
        <ActionForm key={tab} stickySave formKey="contract" action={save}>
          <p className="text-sm text-muted-foreground">
            The fixed paragraphs printed on your sales contract. The labels and
            boxes cannot be changed. A contract that is already final keeps the
            wording it was made with.
          </p>
          <p className="text-sm font-medium">
            This wording is your legal responsibility. Have it checked before
            you change it.
          </p>
          <ContractTextFields
            initial={resolveContractText(row.contract_text)}
          />
        </ActionForm>
      )}

      {tab === "integrations" && google && (
        <GoogleIntegration
          status={google.status}
          configured={googleConfigured()}
          result={typeof query.google === "string" ? query.google : null}
          choices={google.choices}
          pick={pickGoogleLocationAction}
          disconnect={disconnectGoogleAction}
        />
      )}
    </main>
  );
}
