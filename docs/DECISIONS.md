# Decisions

Newest first. Each entry: date, what, why.

## 2026-12-02: home page reviews as a moving strip

- What: the `reviewsLayout: "carousel"` option (SPEC 27, 4C.5) now shows a strip that moves right to left without end, with no arrows or dots, instead of a carousel. The stored value stays `carousel` so no data changes; Settings calls it "A strip that moves by itself". It needs at least 3 reviews, else the grid shows.
- How: CSS transform animation only; the set is repeated so the loop has no gap, and only the first copy reaches screen readers and the keyboard. Hover, a touch, or keyboard focus pauses it. With reduced motion it is a still row to scroll by hand. Long reviews are cut to five lines with "Read more".
- Why: Talal asked for it. The home page "Read all reviews" button was also removed at Talal's request; `/reviews` stays.

## 2026-12-02: the Classic theme (Phase 4C)

- Talal approved the study in `docs/design/classic-theme.md` and items 1 to 11 of its section 10 as theme options; print window sticker and a financing form stay out (§21); review cards keep the "Google" label instead of Google's logo.
- The reference screenshots folder `docs/design/nouhauto/` did not exist, so the live site was studied directly; screenshots stay outside the repo.
- The font is Titillium Web, the same free Google font the old site uses. It is set not to preload, so other dealers' pages do not download it.
- Nouh Auto is switched to Classic in Settings, not by code or a database change, so no dealer detail goes in code.

## 2026-12-02: building Phase 4B

- The weekly route is `/api/cron/google-reviews` on any dealer address, called with the `SITE_URL` secret, because the platform address does not exist until Phase 8.
- Connecting and disconnecting run as the signed-in member through two database functions (`set_google_connection`, `clear_google_connection`) that check membership. So only the weekly route and Sync now need the secret key (CLAUDE.md rule 6).
- The refresh token column is not granted to signed-in users at all; the encrypted token is written and read only by those functions and the import.
- Content > Reviews moved to the new Customer reviews tab; its old address leads there.
- Browser tests use a local stand-in for Google (`tests/e2e/google-stub.mjs`). Picking among several Google locations is built but only tested through its parts, since the stand-in has one location.
- On this Windows computer the first connection from a process to a local server can stall for about 20 seconds; the tests retry. It does not affect Netlify.

## 2026-12-02: Google reviews through the Business Profile API (Phase 4B)

- Talal asked for §25 and "Phase 4B". §25 is Analytics, so this is §26, which replaces the Places API version (Phase 2D). Its code and the `google_place_id` column are removed.
- Google's Business Profile API policies also limit storage: content "must be stored temporarily for no more than 30 calendar days" and "cannot be manipulated or aggregated". The weekly sync refreshes every Google review, and any Google review not refreshed for 30 days is deleted. Staff only choose which reviews show; the text is never changed.
- Google's access needs a Business Profile verified for 60 days or more and a website for the business. Google does not say how long approval takes.
- The OAuth consent screen must be set to "In production". In "Testing", Google ends refresh tokens after 7 days.
- Google's docs do not say what happens to a deleted review in the list. The sync treats "no longer returned" as removed; this is checked once access is approved.
- The existing free-text `reviews.source` column is renamed `source_label`, so the new `source` can hold 'manual' or 'google'.
- CLAUDE.md rule 6 gains the cron route and the Sync now action.

## 2026-12-01: Google reviews with a one-day copy (Phase 2D)

- What: Google reviews from the Places API (New), at most 5, kept for one day per dealer.
- Why: Talal chose it. Google's policies say not to store review text and give no allowed caching period for reviews. Fetching on every page view would pass the free 1,000 calls a month at about 33 views a day, then cost about $25 per 1,000. Talal accepted the risk that Google could object to the one-day copy. If Google ever does, switch to showing Google reviews only on `/reviews` with no cache and a daily quota.
- The key is a server secret. Talal sets a daily quota in Google Cloud so the bill cannot grow.

## 2026-12-01: admin look and analytics (Phase 2C)

- SPEC §20's "the admin is plain" is replaced by §20.1 Admin look, at Talal's request: icons, a fixed admin palette with a colour per section, status colours, and light and dark mode.
- §21 listed "CSV import and export" as out of scope. Talal asked for a CSV download of each analytics table, so that one export is now in scope; CSV import, inventory export and feeds stay out.
- §20 said "no carousels that move by themselves". The Lively motion setting (built earlier) has a moving featured strip, chosen by the dealer and off for reduced motion. §20 now says so.
- Revenue counts the selling price of final contracts only (no tax, fees or extra lines). Cars sold counts cars marked sold, with or without a contract, because a car can be sold before contracts were in use.
- Talal's request called `sales` and `vehicle_views` "not built yet"; both exist. Charts show "No data yet" when they are empty.
- The admin's dark mode uses a cookie (no new package). The `dark:` variant now stops at an element with the `light` class, so the Branding preview and light section colours stay light inside a dark admin or a dark site.

## 2026-12-01: section backgrounds and motion

What: new theme keys `sectionBackground`, `sectionColourA`, `sectionColourB` and `motion`, and an optional `background` on each home section. They live in the existing JSON columns, so there is no migration.
Why: Talal asked for them. The hero is left out of the colours because it has its own photo. Motion is CSS plus one IntersectionObserver, with no animation library; only transform and opacity move. A content block that is already on screen when the page loads is shown at once, so nothing on the first screen waits for the script.
Lighthouse was not run locally: the local numbers were wrong before (see 2026-11-30). Check with PageSpeed on the Netlify branch address with Motion set to Lively.

## 2026-12-01: a platform credit in every site's footer

What: the footer ends with "© {year} {dealer name}. All rights reserved.", links to Privacy Policy, Terms & Conditions and Site Map (`/sitemap.xml`), and "Powered by Abo Ayman" linking to Talal's portfolio. The credit lives in `lib/site/platform.ts`.
Why: Talal asked for it. The credit belongs to the platform, the same for every dealer, so it is not a dealer detail under rule 1. The dealer's name comes from its row.

## 2026-12-01: the two financing lines of the contract

What: "Net amount to be financed" and "Cost of borrowing %" are boxes on the sale form that start empty. The contract prints what staff types, or a blank line.
Why: Talal's answer. Nothing is worked out for these two lines; the dealer decides per sale.

## 2026-12-01: a car on a final contract can still be deleted

What: migration `20261201040000_final_sale_car_removed.sql` changes the lock on final sales. The link to the car (`vehicle_id`) may be cleared; nothing else may change.
Why: deleting a car clears that link, and the first lock refused it, so the car could not be deleted. The contract prints from its snapshot and does not need the car.

## 2026-12-01: the barcode reader's .wasm file is kept in the repo

What: `public/vendor/zxing_reader.wasm` is a copy of the file inside the `zxing-wasm` package (version 3.1.8). `proxy.ts` skips `/vendor/`.
Why: by default the library downloads this file from a public CDN. A licence photo must never depend on an outside service. A unit test fails when the copy and the package differ, so an upgrade cannot leave an old file behind.

## 2026-12-01: Talal's answers on the sales contract

- Total balance due is as written in SPEC 24.6. Tax on insurance is calculated with the dealer's tax rate, not typed. There are six usable extra lines, not four. The third odometer statement prints YES or NO. "Tax Id" and "HST #" are one number.
- Deleting a customer is a soft delete: the customer leaves the list, their photo and drafts are removed, and their final contracts are kept and listed on `/admin/sales`. A final contract is the record of a sale, and it must not disappear with one click.
- Net amount to be financed and cost of borrowing % are not typed by staff. How they are worked out is still open; a working rule is in SPEC 24.14.

## 2026-12-01: Customers and sales contract are specified (docs only)

- At Talal's request: a customer list with driver's licence reading, and the used vehicle sales contract (the dealer's bill of sale). New SPEC section 24 and PLAN Phase 2B. No code yet: Talal approves the docs first.
- The sample, `docs/design/sales-contract-sample.pdf`, holds a real person's details. It is git-ignored and was never committed. Nothing personal from it goes into code, tests, seed data or docs.
- CLAUDE.md says to ignore any PDF in `docs/`. This one is the exception, at Talal's instruction: it is the layout to match. Only what is visible on its pages counts; its hidden text layer holds an older variant.
- I read the sample by drawing its pages to images on this computer, with no outside service. The values typed into its form fields did not draw, so I saw the layout and the fixed text, not the person's details.
- Rule 11 (one all-in price) is about the advertised price on the public site. The contract's separate lines (licence fee, tax, and so on) are allowed.
- This reverses nothing in SPEC 21, but it adds personal data the platform did not hold before: customers' addresses and licence numbers, and photos of licences. They are for dealer members only, in a private bucket, never cached and never logged.
- Seven points are open and listed in SPEC 24.14, including the three money rules Talal asked to confirm.

## 2026-12-01: Team invitations

- At Talal's request a member can invite people to their dealer's admin from a new Team page. The invited person opens a private link, chooses a password and becomes staff. The page also lists who has access and lets a member remove staff or withdraw an invitation.
- **Rule 6 changed:** the accept-invitation action now uses the secret key. Public sign-up is switched off (PLAN 7.5), so an account for someone with no session can only be made with it. The key is used only after the invitation's secret has been matched to an open invitation for the dealer on that hostname. The alternative, switching public sign-up back on, would let anyone make an account.
- New table `dealer_invites` with row level security, and migration `20261201020000_dealer_invites.sql`. It must be pushed to the cloud database. Only a hash of the link's secret is stored; the link works once and for 7 days.
- An invitation never changes a password. If the invited email already has an account, the person must enter that account's own password to join. Otherwise whoever holds the link could take over an account that belongs to someone at another dealer.
- The link is shown to the inviter once, with a Copy button, as well as emailed. Email needs Resend (PLAN 5.3 and 7.8), which is not set up yet; until then the inviter sends the link by hand.
- The link is built from the request's host only when that host is one of the dealer's own, so a forged Host header cannot put another site's address in an email.
- Staff can be removed by any member; owners cannot be removed and nobody can remove themselves (a database policy, not only the screen). Everyone still has the same rights in the admin: different permissions stay out of scope (SPEC 21).
- Two database functions: `dealer_team` (members with their emails, for members of that dealer only) and `invite_lookup` (the dealer and email of an open invitation, for whoever holds the secret's hash).

## 2026-12-01: "Unsaved changes" beside Save

- At Talal's request every settings form shows "Unsaved changes" next to its Save button as soon as a value differs from what was last saved, whether it was typed, picked from a list or set by a click on a theme or tile. Putting the old value back clears it. Things that save by themselves (uploads) do not count.

## 2026-12-01: The Visit us section can be customised

- At Talal's request the dealer chooses what the home page's "Visit us" section shows (address, hours and map; map only; map and address; or details only), where the map sits (right, left, above or below the details) and how wide the map is when it has its own row (medium, as wide as the content, or edge to edge of the screen).
- A dealer with no map link always gets the address and hours, whatever is chosen, so the section is never empty.
- The Contact page is not changed by these settings.

## 2026-12-01: The footer can be customised

- At Talal's request, with the dealer's current site as the reference: two more footer layouts (four columns with headings, and one slim row), a choice of footer colour, opening hours in the footer, social links as plain links or round buttons or hidden, an address strip above the footer, and a row of up to 6 badges the dealer uploads.
- The badges are the dealer's own uploads for the same reason as the history badge: regulator, association and provider logos are other people's trademarks. Each needs a name, which is its alt text.
- Social links are words, not brand icons: the icon set no longer ships brand logos.
- The reference footer has a map above it. Ours does not repeat the map on every page: it would load Google's scripts everywhere. The map stays in the Visit us section and on the Contact page.
- Footer links still come from the pages the dealer switched on; they cannot be hand-picked yet.

## 2026-12-01: A history report badge the dealer uploads

- Talal asked for the CARFAX logo in place of the "View the vehicle history report" button. The logo is CARFAX's trademark and its use is governed by CARFAX's dealer programme, so it is not shipped in the platform's code. Each dealer uploads the badge their provider gives them (Branding tab), and it replaces the button on every car page that has a report link. This also works for a dealer who uses another provider, and keeps rule 1 (no dealer details in code).
- At Talal's request the report link (badge or button) sits beside the price, under the Ask, Test drive, Call and Financing buttons, not lower down the page.
- The image is a link with the same accessible name as the button. With no badge uploaded, the button shows as before.
- Its path is stored in `theme.historyBadge`; the other saves keep it.

## 2026-12-01: Models are offered for every picked make

- At Talal's request the model filter no longer needs exactly one make. With several makes picked, one Model list shows the models of all of them, each with its make in front ("Honda Civic"). Talal asked for one list rather than a list per make. This changes SPEC 10.
- A picked model narrows its own make only: with Honda and Mazda picked and "Civic" ticked, the list shows Civics and every Mazda. Filtering both makes by the one model would have hidden the Mazdas the shopper just asked for.
- Unpicking a make drops its models. A model in the URL that belongs to no picked make is ignored.

## 2026-12-01: The Branding choices are grouped

- At Talal's request the ready-made themes are shown in four groups by the kind of colours they use (light and clean, soft and warm, dark, bold colour), and the Look settings are in six named sections by the part of the site they change. Each section can be closed; all start open so nothing is hidden.

## 2026-12-01: Filter styles, and the preview follows the last change

- At Talal's request the car filters get four looks (plain list, inside a card, each group in its own box, round chips) and three places (left, right, above the cars). On a phone the filters still open as a full-screen sheet; the look applies there too.
- With chips the tick box is hidden from sight but still there, so the keyboard and screen readers work as before.
- In the Branding tab, changing a setting scrolls the preview to the part it affects and outlines that part for a moment. The preview gained a small inventory page so the filter choices can be seen.

## 2026-12-01: The headline and the search box can be placed by hand

- At Talal's request there are two new settings, one for the headline and one for the search box: any of nine spots over the top photo or video, or under it. So the text can sit on the picture with the search under it, or the other way round.
- "Automatic" (the default for both) keeps the look of the chosen top section layout, so no existing site changes.
- On a phone the two blocks stack inside the picture, in order; nine separate spots do not fit a small screen. "Under the picture" applies on every screen.
- The two-halves layout ignores these settings: its text already has its own half.

## 2026-12-01: A slideshow at the top of the home page

- At Talal's request the dealer can choose up to 6 photos and videos for the top of the home page, in order, shown one after another with a soft fade. Each photo stays 4, 6, 8 or 10 seconds; a video plays to its end. While the slideshow is on it replaces the single hero image and moving background.
- The dealer can upload up to 7 of their own slideshow photos. They go in the existing `dealer-assets` bucket as `{dealer id}/slide-{time}`, so no migration. Their own uploaded videos can be used too. Links cannot be slides.
- The list is stored in `theme.heroSlides` as references and saved from the Home page tab, like the highlights. The save checks that every own file belongs to that dealer.
- Only the slide on screen and its neighbours are in the page, and a video loads only when its turn comes, so a long slideshow does not slow the first view.
- A visitor who asked their device for less motion sees only the first slide.

## 2026-12-01: No car at the top of the home page

- At Talal's request the top section no longer shows a featured car beside the headline, in any theme or layout. The "split" layout is now simply the headline on the left. The "two halves" layout shows the dealer's top photo or video on its other side, never a car photo. Cars start in the Featured cars section.

## 2026-12-01: The top bar can be customised

- At Talal's request the dealer chooses what the thin bar above the menu shows (address, phone, both or neither), where the text sits (spread, left, centre, right), and may add a short message of their own (80 letters at most). With nothing to show, the bar is hidden.
- A ready-made theme does not change the dealer's own message.

## 2026-12-01: The map loads when the visitor scrolls to it

- At Talal's request the map no longer waits for a click on "Show map". It loads by itself when it comes within about 200 px of the screen. The button stays as a fallback for a browser that cannot detect this.
- The page still loads without the map's 1.2 MB of scripts, so the first screen is as fast as before. The cost: Google is contacted for every visitor who scrolls that far, and at once on a page where the map is near the top (Contact).

## 2026-12-01: Dealers upload their own background videos

- At Talal's request a dealer can upload up to 7 background videos on the Home page tab, pick one, and delete them. The "My own video link" option stays.
- New public bucket `dealer-videos` (MP4 or WebM, 20 MB each) with the same per-dealer folder policies as the photo buckets. New migration `20261201010000_dealer_videos.sql`; it must be pushed to the cloud database before uploads work there. This changes SPEC 12, which said there is no video upload.
- No table: the list is the files in the dealer's folder. The chosen video is saved in `hero_video_url` as a reference (`/dealer-videos/{dealer id}/hero-{time}.mp4`), like a library video, and the page builds the address from it. The save checks the file belongs to that dealer.
- The limit of 7 is checked in the admin screen. The size and type limits are enforced by the bucket itself.
- 20 MB each keeps one dealer under about 140 MB of the free plan's 1 GB. Video views also count toward the free plan's monthly transfer; check it before launch.
- Four library videos were removed at Talal's request: highway from the air, drive at sunset, road through the hills, city traffic at night. A site that had one of them selected shows no video until another is chosen.
- Saving in the admin now shows a clear banner at the top of the screen.

## 2026-12-01: Search box strength and hero photo position

- At Talal's request: `heroSearchOpacity` (0 to 100) makes the box behind the home page search see-through. Only the box fades; the fields and the button stay solid so the search stays usable. Under 50 on a photo or video, the field labels turn white with a soft shadow so they can still be read.
- At Talal's request: `heroPosition` picks which part of the top photo or video stays in view when it is cropped (nine positions).

## 2026-12-01: Headline text strength and editable highlights

- At Talal's request: `heroTextOpacity` (20 to 100), a slider for how see-through the headline text over the top photo or video is. The search box stays solid.
- At Talal's request the dealer can write their own highlights row on the Home page tab: one to four items, each with an icon and a link from fixed lists, a title and a short text. Until they do, the list still follows their features.
- The highlights are stored in `theme.highlights`, not in a new column, to avoid a migration while there is one cloud database. Because two tabs now write `theme`, the Branding save keeps the stored highlights and the Home page save keeps the rest of the theme.
- Links come from a fixed list, never a typed address, and a link to a page that is switched off renders as plain text.
- The row now spreads its items evenly for two, three or four.

## 2026-11-30: 35 themes, colour strength, and a menu bug

- Bug: with the see-through menu, pages other than the home page slid under the menu after a click from the home page. Next keeps the page you left in the document with an inline `display: none`, and the CSS `:has()` rule still saw its hero photo. The rule now ignores a hidden page. A browser test covers it.
- New: `heroTintOpacity` (0 to 100), a slider for how solid the colour over the top photo or video is. Unset keeps the built-in shade. The Branding preview now shows the dealer's real top photo under it.
- New: `cardRatio` for the car photo shape, and ten more themes (35 in total).

## 2026-11-30: 25 themes, and the preview beside the picker

- At Talal's request: ten more themes (Neon, Heritage, Metro, Boutique, Garage, Coastal, Executive, Express, Gallery, Spotlight), 25 in total, and two more suggested palettes (Slate, Colour block).
- Four more theme keys, each its own setting: `heroTint`, `headingStyle`, `topBar`, `footerStyle`. No migration.
- On wide screens the Branding tab shows the choices on the left and the live preview on the right, where it stays in view while scrolling. On narrow screens the preview is under the choices as before.
- Colour block darkens a bright logo colour (yellow, for example) until white text reads well on it.

## 2026-11-30: Ten more themes and layout controls

- At Talal's request there are now 15 ready-made themes (10 new: Cinema, Magazine, Marketplace, Luxury, Sport, Minimal, Family, Local, Split, Showcase) and one more suggested palette (Cream).
- New theme keys, each also its own setting on the Branding tab: `headerStyle`, `cardLayout`, `columns`, `buttonShape`, `buttonStyle`, `sectionStyle`, `spacing`, and three more `heroLayout` values (full, halves, search). No migration.
- Most choices are one class on the site wrapper with the rules in `globals.css` (`lib/theme/layout.ts`), so pages and components did not each need a variant. Site buttons carry `btn-primary` or `btn-plain` so those rules can find them.
- Theme enums now fall back to their default when a stored value is unknown, so an older deploy never drops the whole theme because of a newer value.
- The see-through menu uses CSS `:has()` and only applies on a page whose top section has a photo or video. Elsewhere the menu is the normal one.
- The price stays under the photo in every card layout, with its disclosure text (SPEC 17). Only the car's name goes on the photo.
- A theme does not reorder home sections; that stays on the Home page tab.

## 2026-11-30: Hero photo and video library

- At Talal's request the Home page tab offers 8 ready-made hero photos and 5 short looping background videos, like the moving background on the dealer's current site. Talal asked me to choose them.
- The files are from Pexels (free for business use, no credit needed) and live in `public/library`, about 17 MB. Sources are listed in `docs/library-credits.md`. No outside service is called.
- A chosen photo is copied into the dealer's own storage as the hero image, so nothing new is stored. A chosen video is saved in `hero_video_url` as a `/library/videos/...` path; the field now accepts an https link or a library path. No schema change.
- `proxy.ts` skips `/library/` so the files are served as plain static files on every dealer hostname.
- Rule 13 (no invented content): these are stock scenes the dealer picks on purpose, and the picker says a photo of their own lot is better. Scenes showing another dealer's name or people were left out.
- Videos use more data than photos. Check Netlify's free allowance before launch.

## 2026-11-30: Colour palettes and look controls

- At Talal's request the dealer can now set five colours (primary, secondary, accent, background, neutral), a heading font, the top section layout and the car card style, or pick a ready-made theme. All are new optional keys in `theme`, so no migration and older code ignores them.
- Palette suggestions come from the logo: the browser reads its main colours with a canvas, and plain colour maths builds light and dark palettes around them and fixes weak contrast. No AI service and no new dependency, so it stays free.
- A saved background colour now decides light or dark; `style` is kept in step with it. The separate "Site style" select is gone from the Branding tab; the same looks are reached with the background colour and the heading font.
- Borders, cards and muted tones are mixed from background and neutral, so any palette stays consistent across the site.

## 2026-11-30: About page switch

- New feature switch `about` (default on), at Talal's request to let the dealer hide secondary pages. Off: `/about` returns not found and leaves the menu, footer and sitemap. SPEC section 3 listed About as always shown; this changes that.
- Contact, Privacy and Terms stay always on. Contact is where the ask-a-question buttons lead, and the forms must link to the privacy policy (SPEC 17).

## 2026-11-30: Dark site style

- Talal still disliked the redesigned home page (colours, plainness, fonts, order) and chose a dark, premium look.
- New theme setting `style`: `light` (default) or `dark`, chosen in Settings, Branding. Dark puts the whole public site on a near-black background, using the existing `.dark` colour tokens, and sets h1 and h2 in a narrow display font in capitals. The admin is never dark.
- New font: Barlow Condensed, loaded with `next/font` (self-hosted, no outside request). It is used only for headings in the dark style.
- The home hero now shows a large photo of the dealer's top car beside the headline when there is no hero photo. In the dark style it has a soft glow in the brand colour.
- Default home order is now: hero, highlights, featured, body styles, about, reviews, location, contact.
- `style` is a new key, not a new value of an old key, so the older production code ignores it safely. Adding a value to the `font` list would have made production drop the dealer's whole theme until it was redeployed.
- The second test dealer now uses the dark style, so the browser tests cover it.
- The settings file for `scripts/create-dealer.ts` is now `.env.cloud`. Its old name, `.env.production.local`, is one Next.js loads when building, which pointed local builds at the cloud database.
- `getDealerBySlug` returns nothing for any name that cannot be a dealer slug, without asking the database. The build prerenders `/_/...` and `/-/sitemap.xml` and must need no database.

## 2026-11-30: Home page redesign and Netlify contributor rule

- Talal did not like the first home page and chose a bold photo hero and more use of the brand colour.
- New home section `highlights` (reasons to buy). Each item follows a feature switch, and the pricing item shows the dealer's own `price_disclaimer`. A dealer whose saved list lacks a section gets it added, switched on, in its default place.
- The hero has a quick search (make, body type, max price) that opens `/inventory` with those filters. With no hero photo it uses the brand colour as its background.
- The featured section shows featured cars first, then the newest, up to six, so a dealer with few featured cars does not get an empty-looking page.
- The brand colour is now also used for a bar above the header, the heading accents, the contact band and the footer's top line. The footer is dark. No new colour settings were added.
- Netlify Free builds a private repo only for commits from the one linked Git account. This computer signed commits as `tshamout`, and Netlify is linked to `MohammadTalal`, so every build failed after the repo went private. Netlify checks the GitHub account that pushes, so signing commits as MohammadTalal did not help and was undone. Talal chose to make the repo public again for now, after deleting the stored backup and disabling the weekly backup job. While the repo is public there are no backups; switch it back to private and turn the job on again before real leads arrive (then either push as the linked account or link `tshamout` in Netlify).
- Production was still serving the old serif font after the fix was merged. Its styles came from before the fix; verify the font on production after the next deploy.

## 2026-11-30: Weekly backup and test restore (7.13)

- The backup job ran green on `main`. Talal first made the repo private: it had been public. The git history holds no secret key, database password or `.env` file.
- The first two runs failed with "password authentication failed". The database password had three `@` signs, and the backup tool did not accept them percent-encoded. Talal reset the password to letters and numbers only. Keep database passwords free of symbols.
- Test restore: the backup's `data.sql` was loaded into an empty local database built from our migrations. It restored the dealer, its domain, both cars, 4 photo rows, 3 pages, the private settings and the owner login, linked correctly. The local seed data was put back after.
- How to restore: build an empty database with the migrations, delete the two `storage.buckets` rows the migrations add, then load `data.sql` as `supabase_admin` with `SET session_replication_role = replica`.
- Photo files are not in the backup, only their rows. Staff keep the originals (SPEC 23.1).

## 2026-11-30: Production deploy on the test address (7.7, first half)

- Talal asked for the production deploy. `main` was fast-forwarded to the Phase 7 work and he published it in Netlify.
- Live at `https://nouhauto.netlify.app`. Checked from outside: every public page loads, `/admin` goes to the login page, `/platform` is not reachable, and indexing is blocked by the `noindex` header and `robots.txt`.
- Two production deploys so far this month (the first empty one and this one): about 30 of the 300 Netlify credits.
- 7.6 is ticked: dealer #1 exists and Talal entered two real cars by VIN through the admin.
- Still open in 7.7: the dealer's approval, the real domain and DNS.
- 7.12: the keep-alive job ran green on `main` after Talal added its two secrets. It now runs daily.
- Known small thing: the plain 404 page (for a path that matches no page) has the title "Dealer platform".

## 2026-11-30: Speed target met on Netlify (6.5)

- Google PageSpeed, mobile, on the Netlify branch address with two real cars: home 97, inventory 96, car page 90. Desktop is 100 on all three. Accessibility and best practices are 100.
- The car page is exactly on the target. Its main photo is the full 1600 px file (about 300 KB), which sets its paint time at 3.3 seconds on a slow phone connection. A middle photo size would help if it slips.
- SEO shows 66 to 69 there because the test address blocks indexing on purpose.
- Lighthouse run on Talal's computer gave 75 to 81 for the same pages. It counted every file as uncompressed, on Netlify too. Do not use that computer's Lighthouse for speed scores.
- Found on Netlify, not locally: the site font fell back to a serif font because a theme variable was left undefined in that build. Fixed, with a browser test.
- Netlify renders each page on request rather than serving it from its cache (Cache-Control: private, no-store). Pages answer in about 0.4 seconds. Look at this again if Netlify credits climb.

## 2026-11-30: Phase 7, cloud database and dealer #1

- The cloud Supabase project is "Nouh Auto" (`sguguhixxtdracmrezka`), Free plan. Its region is US East (`us-east-1`), not Canada: the "Americas" choice at creation picked it. Leads are therefore stored in the United States. The region cannot be changed without a new project; Talal decides before the real domain goes live, and the Privacy page must say where data is stored. Talal ran `supabase db push --remote` himself; all 6 migrations applied.
- Checked from outside with the public key: public reads work, private tables and all writes are refused, and sign-ups are off.
- The reset email template cannot be edited yet. Supabase only allows it after custom SMTP is set up, so it moves to 7.8 with Resend. Until then the owner logs in with the temporary password.
- Dealer #1 was created with `scripts/create-dealer.ts`: slug `nouh-auto`, primary hostname `nouhauto.netlify.app`.
- `DEFAULT_DEALER_SLUG` in Netlify is `nouh-auto` for Deploy Previews and branch deploys, and empty for production.
- A secret key was shown in a screenshot during set-up. Talal replaced it with a new one before it was used.

## 2026-11-30: Phase 7, the parts that need no account

- Ticked: 7.1, 7.2 and 7.3. Everything else in Phase 7 waits for Talal's steps.
- 7.3: `tests/unit/guards.test.ts` reads every server action and fails if one does not start with a guard. Five actions are public by design and are listed in that test: `login`, `logout`, `requestPasswordReset`, `completePasswordReset` and `submitLeadAction`.
- 7.6: `scripts/create-dealer.ts` is written and was tested on the local database only. It creates no cars, reviews or people (rule 13).
- New page `/admin/account` to change a password. The create-dealer script sets a temporary password, and without it the only way to change one was the emailed code.
- 7.10: `docs/dealer-guide.md` is written. The walk-through with staff is Talal's.
- 7.12 and 7.13: both workflow files are written and have never run. The three dump commands were tested against the local database, and the data file includes the login users.
- The Supabase CLI now takes the database address as `--remote=URL`, not `--db-url`.
- 7.9 Sentry is skipped for now, by Talal's decision on 30 November 2026. Errors are written with `console.error` and show in Netlify's function logs. `NEXT_PUBLIC_SENTRY_DSN` stays unused.
- Privacy and Terms templates live in `lib/db/page-templates.ts`. Each starts with a notice that it is a template and not legal advice.

## 2026-11-30: Phase 6 search engines, speed and rules

- Subtask 6.5 is not ticked. Local Lighthouse (mobile, default mode): home 99, inventory 76, car page 78. The target is 90 on all three. Accessibility, best practices and SEO are 100 on all of them.
- Why the two pages score low locally: `next start` sends files to a browser uncompressed (checked with a real browser), so Lighthouse counts about 800 KB per page and estimates a 6 second paint. The measured paint is 0.25 seconds. Netlify's CDN compresses files, so measure again on the Netlify address in 7.7 and tick 6.5 only if it reaches 90.
- The home, car and info pages export `ensureStatic = "navigation"`: each is rendered fully on the server and cached per URL, so the HTML arrives complete. The build prerenders one placeholder dealer (`_`) that needs no database.
- The three list pages put the unfiltered first page in the first HTML, then swap in the list for the URL's filters. A direct link to a filtered list can show the unfiltered list for a moment.
- `htmlLimitedBots: /.*/` puts titles and descriptions in the page head for everyone, never streamed in later.
- The list pages print their own canonical link, because it depends on the URL's filters.
- A missing car still answers with status 200 and a `noindex` tag, not 404. Reviewed as planned; the page shell is sent before the car is looked up.
- No indexing on a test address or an unknown host is done with an `X-Robots-Tag: noindex` header from `proxy.ts`, so pages never read the request host and stay cacheable.
- Link prefetching is off on the public site. It cost about 650 KB per page view and extra Netlify requests.
- The view counter uses a plain `fetch`, and the lead form loads its schema when it is sent. Together these keep the Supabase and Zod libraries out of the public pages' first load.
- The map loads only after "Show map" is pressed. It brought about 1.2 MB of scripts to every page that showed it.
- Text on the brand colour is now pure black or white, whichever has more contrast. `#111111` on the first test dealer's orange was 4.39:1.
- `sitemap.xml` and `robots.txt` are public route handlers with no guard. They only read public data.
- Not done by Claude: Google's Rich Results test. It needs a person to paste a car page's HTML into Google's tool.

## 2026-11-30: Phase 5 forms, leads and calculator

- `submitLeadAction` runs with no guard. It is the one public action: shoppers are anonymous. It gets the dealer from the hostname, validates, and uses the secret key only to count, insert and read the lead emails.
- Emails go through Resend's HTTP API with `fetch`. No SDK was added.
- With no `RESEND_API_KEY`, a lead is still saved and `details.emailError` says "Email is not set up". Browser tests always run with no key, so they never send email.
- Email errors are logged with `console.error` for now. Sentry arrives in 7.9.
- The lead form uses a plain form and the shared Zod schema, not React Hook Form. The schema is a union of four modes, which React Hook Form types handle badly.
- The car question form is on the car page itself (`#ask`), not on `/contact?vehicle=`.
- The test drive date is checked on the server in the dealer's time zone. The date field has no min and max, because reading today's date while the page renders stops it being cached.
- The public menu moved to a drawer below 1280 px wide. It now has up to ten links.
- Found by test: the new-leads badge made the phone tab bar taller and it covered table rows. The badge now sits on the icon.
- Subtask 5.3 is not ticked: sending real email needs Talal's Resend key and has not been run.

## 2026-11-30: Phase 4 home, info pages, branding and settings

- New dependency: `react-markdown`, to render the dealer's About, Privacy and Terms text safely. Raw HTML and images in that text are dropped.
- New folder `components/site/` for `HoursTable`, `MapEmbed`, `ReviewList`, `TeamGrid`, `Markdown` and the home page sections.
- One parser per admin form in `lib/validation/forms.ts`, run in the browser and again in the server action (rule 8). One `ActionForm` component wraps every settings and content form.
- Settings tabs are links (`/admin/settings?tab=...`), not client-side tabs.
- The map link may be any `https://www.google.com/maps...` link, not only `/maps/embed`.
- The "rounded" font uses system fonts. Nothing is downloaded.
- The hours table does not mark "open now". That needs the current time on every page view, which would stop the page being cached.
- The menu now includes About, Our team, Reviews and Contact. Test drive, Trade-in and Calculator join it in Phase 5.
- The Contact page shows phone, email, address, hours and map. Its form arrives in Phase 5.
- Not covered by a browser test: favicon, hero image and hero video, and team photo upload. They use the same upload component as the logo, which is tested.

## 2026-11-30: Phase 3 public inventory and car pages

- The payment math in `lib/finance` was built now with its four SPEC tests, because the price block shows "Est. $X bi-weekly". Subtask 5.8 only needs the calculator screen.
- The menu links only to pages that exist. Phases 4 and 5 add their links as the pages arrive (4.8).
- Car page buttons already link to `/contact`, `/book-a-test-drive` and `/payment-calculator`. Those pages arrive in Phase 5 and show "not found" until then.
- A missing or draft car shows the "not found" page with HTTP 200 and a `noindex` tag, not a 404 status. Pages stream inside `<Suspense>`, so the status is sent before the car is looked up. Google treats `noindex` the same way. Review in Phase 6.
- Filter ticks and typed numbers are kept in the browser until the URL catches up. Found by test: a typed price was lost when a tick landed.
- `next.config` sets `images.unoptimized`, and the lint rule against `<img>` is off. Photos use the stored sizes (SPEC 6).
- Not covered by a browser test: page 2 of a list (the seed has 6 cars per dealer; the paging math has a unit test) and a switched-off Sold or Coming soon page.

## 2026-11-30: Phase 2 admin for cars

- Playwright was added now, not in Phase 7, so the admin could be proven in a real phone-sized browser. Subtask 7.2 only needs to extend it to the public pages.
- New dependencies: `react-hook-form` and `@hookform/resolvers` (the car form), `@dnd-kit/*` (photo drag that works with touch), `@playwright/test`.
- The car form uses plain HTML selects, checkboxes and a native `<dialog>`, styled with Tailwind. They work well on phones and add no library.
- A new car is saved as a draft first. Photos and the status buttons are on the edit page that opens next.
- `published_at` is set the first time a car becomes public, including Coming soon. From then the slug never changes.
- The upload progress bar moves in steps (resize, full file, thumbnail, saved). The Supabase upload call reports no byte progress.
- VIN test fixtures are two real VINs from Talal: a 2021 Honda Civic and a 2015 Mazda3.
- `sessionClient()` calls `connection()` first. Without it, link prefetch ran the Supabase session code in a prerender and Next.js logged errors.
- The delete button for a car is named "Delete car", so it is not confused with a photo's "Delete".

## 2026-11-30: Phase 1 auth and routing

- Rule 4: every admin page calls the guard itself. Next.js renders a layout and its page side by side, so a layout guard alone let the page's content render for a non-member. Found by test.
- The login, logout and password reset actions run without a guard. They are the login flow itself.
- `proxy.ts` sets an `x-dealer-slug` request header from the hostname and removes any value the browser sent. Server actions read the dealer from it (`lib/tenant/current.ts`).
- `proxy.ts` redirects a logged-out visitor on `/admin` pages to the login page early. The guard still decides access.
- Layouts and pages read the dealer inside `<Suspense>`, as Cache Components requires for a route param.

## 2026-11-30: Branches

- Work happens on a branch per phase (`phase-0`, `phase-1`, ...). Netlify builds a free branch deploy for each push.
- `main` is the production branch. Merge into it only when Talal asks for a production deploy, because a production build may cost credits even while auto publishing is locked.

## 2026-11-30: Local Supabase set-up

- The Supabase CLI now writes `supabase/config.jsonc`, not `config.toml`. The docs follow.
- Local Supabase uses ports 55320 to 55329, because another project on Talal's computer uses the defaults. The local API is `http://127.0.0.1:55321`.
- Realtime, edge functions, analytics and S3 are turned off locally. The app does not use them.

## 2026-11-30: Sending domain

- Emails are sent from the dealer's domain, `mail.nouhauto.ca` (DNS at GoDaddy). Talal's choice.
- Resend Free allows one domain, so a second dealer will need a paid plan or a shared domain. Review in Phase 8.

## 2026-11-30: Doc review before Phase 0

- `CLAUDE.md` moved to the repo root. Claude Code only loads it from there.
- Rule 5: the view counter may call its RPC from the browser. A server action per page view would cost Netlify credits.
- Rule 6: the secret key is also allowed in test set-up. RLS tests need it to create fixtures.
- A fourth Supabase client, `browserClient()`, for direct photo uploads only.
- Grants are explicit: defaults revoked from `anon` and `authenticated`, full access granted to `service_role`.
- Dealer asset file names carry a version, so a replaced logo shows despite the one-year cache.
- Hostname lookups use only the 60-second memory cache. The `domains` cache tag is removed.
- New subtasks 0.8 (host check) and 0.9 (CI).
- Supabase Auth email goes through Resend SMTP. The built-in email only reaches project team members.

## 2026-12-21: Deals schema change

- What: migration `20261221155527_deals.sql` adds `cancelled` to `sale_status`, and `deal_type`, `wholesale` and `co_customer_id` to `sales`. The final-sale check is renamed `sales_final_has_snapshot` and now reads `status <> 'final' or ...`.
- Why: Talal asked for a Create deal page and Deals list like his old system. A deal reuses `sales` instead of a new table, so contracts, RLS and the final-sale lock stay as they are. The check is written without the new enum value, because Postgres cannot use a value in the transaction that adds it.
- The cloud database needs this migration: Talal runs `supabase db push`.

## 2026-12-21: Staff payment calculator

- What: a "Payment calculator" button in the admin menu opens a popup on every admin page. It has vehicle price, additional fees, trade-in, lien, down payment, duration, tax 1, tax 2 and interest rate, each with a slider and a number box, and payments update live. `calculateStaffPayments` in `lib/finance` feeds the SPEC 15 function with price + fees and tax 1 + tax 2, so fees are taxed with the price. The public calculator is unchanged.
- Why: Talal asked for the calculator from his old system, for staff. The fee field is allowed because it is never shown on the public site; §17 is about advertised prices. A first version put a popup on the public car page; Talal wanted it in the admin instead, so that change was undone.
- The popup is placed inside the admin frame (Dialog `container`), so it follows the admin's light or dark. Dialog and Slider come from `@base-ui/react`, already installed. No new dependency.

## 2026-12-21: Deal notes column

- What: migration `20261221171828_deal_notes.sql` adds `sales.notes` and replaces `private.lock_final_sale()`. A final deal now also takes changes to `notes`; the earlier rule (a deleted car may clear `vehicle_id`) is kept.
- Why: Talal wants staff notes on a deal, also after it is delivered. Every other value of a final contract stays locked.
- The cloud database needs this migration: Talal runs `npx supabase db push --remote`.

## 2026-12-22: More car details, tags and disclosures

- What: migration `20261222024536_vehicle_details.sql` adds to `vehicles`: `tags` (up to six), `condition` (used or new), `in_stock_on` (the day the car came into stock; old cars get the day they were added), `show_vin`, `disclosure_details` (JSON: brand, yes/no answers, odometer at appraisal, repair total in cents) and three https links: `repair_report_url`, `window_sticker_url`, `video_url`. The car form now has General, Disclosures and Attachments tabs.
- Why: Talal asked for the details of his old system's car form, and tags such as CERTIFIED on the inventory list. Tags show on cards, list rows and the car page. Each "Yes" disclosure answer, a brand other than N/A and the repair total show on the car page. A hidden VIN is dropped in `lib/db`, so it never reaches a page or the structured data. Days in stock now count from `in_stock_on`.
- Left out: internal tags (the `vehicles` table is readable by the public, so they would not stay internal), file uploads for attachments (links only for now), the title template, and an odometer in miles (distance stays in km).
- The cloud database needs this migration: Talal runs `npx supabase db push --remote`.

## 2026-12-22: Colour swatches and exact colour names

- What: migration `20261222032701_colour_names.sql` adds `exterior_color_name` and `interior_color_name` (up to 40 characters). The car form picks colours from big swatches with names, plus an optional exact name such as "Soul Red Crystal". Burgundy, Teal and Tan join the colour list. The swatch colours live in `lib/inventory/colours.ts`, so components carry no colour values.
- Why: Talal asked for colour picking like his old system, done better. Filters still use the plain colour; the site shows the exact name when there is one.
- The cloud database needs this migration: Talal runs `npx supabase db push --remote`.
