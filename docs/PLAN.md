# PLAN: Dealer Website Platform

Fourteen phases, 126 subtasks. Work top to bottom. Subtask numbers match the PDF plan;
0.8, 0.9, 7.12, 7.13 and all of Phases 2B, 2C, 2D, 4B and 4C are new. They were added after
Phase 7 had started, so they are built out of order, when Talal asks.

## For now

- The goal is a test with one dealer, Nouh Auto, at $0 a month on free plans (Â§23).
- Build Phases 0 to 7. Phase 8 waits until a second dealer signs.
- Never turn on a paid plan. If a free limit blocks the work, stop and say so.
- Phases 0 to 6 are built and tested on your own computer. The cloud database and
  the first real deploy come in Phase 7. Do 7.5 earlier if you want to show the
  dealer progress sooner.

## How to use this file

- Do one phase per session. Stop at its "Done when" line.
- Tick a box only after `pnpm check` passes and the change is committed.
- `(Â§N)` points to a section of `docs/SPEC.md`. Read it before the subtask.
- **[HUMAN]** means Talal must do or decide something. Ask, then wait.
- Write tests with each feature. Phase 7 only fills gaps.
- If something here cannot be done as written, say so and log it in `docs/DECISIONS.md`.

## Before Phase 0: Talal provides

- [ ] **[HUMAN]** A current Node.js LTS, pnpm, and Docker (for local Supabase). On Windows: Docker Desktop with WSL2.
- [ ] **[HUMAN]** An empty private GitHub repo. Claude runs `git init` locally and connects it.
- [ ] **[HUMAN]** One or two screenshots of the look you want in `docs/design/` (Â§20). Optional but recommended.
- [ ] **[HUMAN]** One real VIN from any public listing, for the VIN decode test fixture (Â§11).

Free accounts for Netlify, Supabase and Resend are needed at the subtasks marked below, not before. Sentry's free plan is optional.

---

## Phase 0: Project setup (1 day)

Goal: an empty project that builds, deploys and has a database you can change from code.

- [x] **0.1 Accounts** **[HUMAN]** Create a free Netlify account and link the repo. Turn off automatic publishing to production (Â§23.1). No cloud Supabase project yet: development uses local Supabase. Resend can wait until Phase 5.
- [x] **0.2 New app** Create the Next.js app with TypeScript (strict), Tailwind CSS, ESLint and Prettier. Turn on Cache Components. Add the scripts from `CLAUDE.md`. Add a README, pin the Node version (`.nvmrc` and `engines`), and add `.gitattributes` with LF line endings.
- [x] **0.3 UI kit** Add shadcn/ui. Define the theme CSS variables `--brand`, `--brand-foreground`, `--radius` and map them in Tailwind (Â§12).
- [x] **0.4 Folders** Create the folder layout from `CLAUDE.md`. One Next.js project only, no packages.
- [x] **0.5 Secrets** Add `.env.example` (Â§18) and git-ignore `.env*`. **[HUMAN]** fills `.env.local`. Netlify environment variables come in Phase 7.
- [x] **0.6 Database in git** Set up the Supabase CLI and `supabase/migrations/`. `pnpm db:start` and `pnpm db:reset` work locally.
- [x] **0.7 First deploy** Push a branch to GitHub. **[HUMAN]** confirms the Netlify Deploy Preview or branch deploy link opens. No production deploy yet.
- [x] **0.8 Host check** On the Netlify preview, prove the parts everything else depends on: `proxy.ts` rewrites by hostname, a `[dealer]` route renders, `'use cache'` with a tag works, and a server action refreshes that tag. Use hard-coded test data, no database. If one fails on Netlify, stop and tell Talal.
- [x] **0.9 CI** A GitHub Actions workflow runs `pnpm check` on every push. From Phase 1 it starts local Supabase first.

**Done when:** a test page is live on a Netlify preview link, the host check passes, the build passes with no database, and one test migration runs against the local database with `pnpm db:reset`.

---

## Phase 1: Database, dealers and login (3 to 4 days)

Goal: the app knows which dealer it is serving and who is logged in.

- [x] **1.1 Dealer tables** Migration for the schema, enums, `dealers`, `dealer_private`, `dealer_domains`, `dealer_users`, `platform_admins` (Â§4.1).
- [x] **1.2 Content tables** Migration for `vehicles`, `vehicle_photos`, `leads`, `reviews`, `team_members`, `pages` (Â§4.2).
- [x] **1.3 Security rules** Migration for helpers, grants and every policy (Â§5.1). RLS is on for every table.
- [x] **1.4 Photo bucket** Migration for the two buckets and storage policies (Â§6).
- [x] **1.5 Find the dealer** `proxy.ts` and `lib/tenant`: hostname lookup, redirect to primary, rewrite to `app/[dealer]/`, platform host handling (Â§2.1). `app/[dealer]/layout.tsx` loads the dealer or returns 404.
- [x] **1.6 Local testing** `dealer1.localhost:3000`, `dealer2.localhost:3000` and `platform.localhost:3000` work (Â§2.2). The platform host shows a placeholder page until Phase 8. Note the hosts file lines in the README.
- [x] **1.7 Login** The four Supabase clients (Â§8). Login, logout and code-based password reset under `/admin` (Â§7). Locally, turn off public sign-ups and set the reset email template in `supabase/config.jsonc`. The cloud project gets the same two settings in 7.5.
- [x] **1.8 Guard the admin** `requireDealerMember` and `requirePlatformAdmin` in `lib/auth` (Â§7). `/admin/(protected)` layout uses the guard. Session refresh only on `/admin` and `/platform` paths.
- [x] **1.9 Typed data layer** `pnpm db:types` generates types. Create `lib/db` with the first public and admin functions (Â§8). No query outside `lib/db`.
- [x] **1.10 Seed data** `supabase/seed.ts` as described in Â§19, with generated placeholder photos.
- [x] **1.11 Leak test** Automated RLS tests for every case in Â§5.3. They run in `pnpm test`.

**Done when:** the two test hostnames show two different dealer names, a Dealer A user can open `/admin` only on Dealer A's hostname, and every leak test passes.

---

## Phase 2: Admin, manage cars (5 to 6 days)

Goal: dealer staff can add, edit, remove and mark cars as sold. This is the core of the product.

- [x] **2.1 Admin layout** `AdminShell`: sidebar (Inventory, Leads, Settings, Content), dealer name, logout. Works well on a phone.
- [x] **2.2 Inventory table** `/admin/inventory`: thumbnail, year / make / model, stock number, price, status, days in stock. Search box, status filter, sort.
- [x] **2.3 Add car: VIN step** VIN field and Decode button calling the server action in `lib/vin` (Â§11). Every filled field stays editable. Unit tests use the recorded fixture.
- [x] **2.4 Add car: details step** Price, special price, call-for-price switch, odometer, colours, transmission, description, feature checklist, disclosures, history report link, featured switch (Â§4.2).
- [x] **2.5 Checks** One Zod schema for the car form, used in the browser and in the server action. Stock number unique per dealer with a clear message. Slug rule from Â§9.2.
- [x] **2.6 Photo upload** `PhotoUploader`: many files at once, resize in the browser, WebP with JPEG fallback, direct upload, progress and retry (Â§6). Test with phone photos.
- [x] **2.7 Photo order** Drag to reorder, choose the cover, delete a photo and its files.
- [x] **2.8 Status buttons** Save as draft, Publish, Coming soon, **Mark as sold**, Undo sold, with the rules in Â§9.1. One click from the table and from the edit page.
- [x] **2.9 Remove car** Delete with a confirm dialog that offers "Mark as sold instead" for an available car. Removes the row, photo rows and files.
- [x] **2.10 Edit and copy** `/admin/inventory/[id]` uses the same `VehicleForm`. A Duplicate button creates a new draft without photos.
- [x] **2.11 Refresh the site** Every car or photo change refreshes the cache tags in Â§8.
- [x] **2.12 Polish** Empty states, loading states, plain error messages, unsaved-changes warning.

**Done when:** on a phone, a staff user adds a car by VIN with 20 photos in under 5 minutes, marks it sold in one tap, and a query as an anonymous user shows the new status.

---

## Phase 2B: Customers and sales contract (5 to 6 days)

Goal: staff keep customers, read a driver's licence with the phone's camera, and make, finalize and print the used vehicle sales contract. Read §24 first. The sample is `docs/design/sales-contract-sample.pdf`: it holds a real person's details, is git-ignored, and nothing personal from it may be copied anywhere.

- [x] **2B.1 Confirm the open points** **[HUMAN]** Talal answers the list in §24.14 (the three money rules, the extra lines, the third odometer statement, the tax number, deleting contracts). Update §24 with the answers before any code.
- [x] **2B.2 Database** One migration: `customers`, `sales`, `sale_status`, the trigger that locks a final sale, the new columns on `dealers` and `dealer_users`, Row Level Security, and the private bucket `customer-documents` with its policies (§24.2). Regenerate `lib/db/types.ts`. Add both tables and the bucket to the leak tests. **[HUMAN]** pushes the migration to the cloud database later.
- [x] **2B.3 Dealer profile** Fax, tax ID / HST number and dealer registration number in Settings, Profile (§24.10).
- [x] **2B.4 My profile** Full name and registration number for each staff user on `/admin/account`, now "My profile" (§24.10).
- [x] **2B.5 Licence parser** `lib/licence`: a pure AAMVA parser with the name fields, both date formats and province names (§24.3). Unit tests with a made-up barcode string.
- [x] **2B.6 Licence photo** Add `zxing-wasm`, with its `.wasm` served from our own site. Decode the PDF417 barcode in the browser from the full-size photo; the camera opens on a phone. The fixed message when it cannot be read (§24.3).
- [x] **2B.7 Customers** Sidebar item, list with search, add (photo, then the form to check), edit, the private photo through a signed URL, soft delete with the second confirm (§24.4). All storage through `lib/storage`.
- [x] **2B.8 Money** `lib/finance`: one pure function for every contract line (§24.6). Unit tests, with the 6,000.00 case.
- [x] **2B.9 Sale form** "New sale" from a customer, pick a car that has a VIN, the sections in the sample's order, prefilled values, live totals, save as draft. One Zod schema (§24.5).
- [x] **2B.10 Contract text** The default paragraphs from the sample with the spelling fixed; a Contract tab in Settings to edit them per dealer (§24.9).
- [x] **2B.11 Finalize** The snapshot, the lock, and "Mark this car as sold" (§24.7).
- [x] **2B.12 Printed contract** Two Letter pages that match the sample's page 1 and page 2, signatures and initials left blank, "Print / Save as PDF" (§24.8).
- [x] **2B.13 Tests and guide** Browser test of the whole path. A short part in `docs/dealer-guide.md`.

**Done when:** on a phone, a staff user photographs the back of a licence, checks the fields and saves the customer; makes a sale for a car and sees tax 780.00 and total balance due 6,780.00 for a 6,000.00 selling price; finalizes it; and prints two Letter pages that match the sample. A user of another dealer and an anonymous user can read no customer, no sale and no licence photo.

---

## Phase 2C: Admin look and analytics (3 to 4 days)

Goal: an admin that is quick to scan, in light or dark, and an Analytics page built only from the dealer's own data. Read §20.1 and §25 first.

- [x] **2C.1 Docs** §20.1 Admin look, §25 Analytics, this phase, and the decisions.
- [x] **2C.2 Admin palette and dark mode** `lib/admin/colours.ts`, dark mode for the admin only, the switch in the header, kept in a cookie. The public site, the Branding preview and the contract stay as they are (§20.1).
- [x] **2C.3 Icons and section colours** Coloured sidebar items, page titles with an icon, icons on main buttons and empty states (§20.1).
- [x] **2C.4 Status colours** One status badge with icon and label, used in the inventory table, its filter and the charts (§20.1).
- [x] **2C.5 Analytics data** `lib/analytics` (ranges, change, months, weeks, averages) with unit tests; `lib/db/analytics.ts` queries per dealer (§25.1).
- [x] **2C.6 Analytics page** Sidebar item, date range, number cards, the charts with shadcn/ui charts, "No data yet" (§25.2).
- [x] **2C.7 CSV download** One button per table, made in the browser (§25.2).
- [x] **2C.8 Tests and guide** Browser tests (dark mode, analytics numbers, CSV), a contrast check, a short part in `docs/dealer-guide.md`.

**Done when:** a staff user switches the admin to dark and back, every admin page has its icon and section colour, and on Analytics they see the last 30 days' numbers that match the database, change the range, and download a CSV; another dealer's numbers never show.

---

## Phase 2D: Google reviews with the Places API (replaced)

Built, then replaced by Phase 4B at Talal's request: it showed only 5 reviews
chosen by Google. Phase 4B removes its code and its `google_place_id` column.

---

## Phase 3: Public site, inventory and car pages (5 to 6 days)

Goal: shoppers can browse, filter and open cars on any screen size.

- [x] **3.1 Site shell** `SiteHeader` and `SiteFooter` built only from dealer settings (Â§12, Â§13). Theme variables applied in `app/[dealer]/layout.tsx`.
- [x] **3.2 Car card** `VehicleCard`, `StatusBadge`, `PriceBlock` with the display rules in Â§9.3.
- [x] **3.3 Inventory page** `/inventory`: grid of available cars, result count, `SortSelect` (Â§10).
- [x] **3.4 Filters** `FilterPanel` with every filter in Â§10. Choices and counts come from the dealer's own cars. A drawer on phones.
- [x] **3.5 Filters in the link** Filter state lives in the URL, parsed by one Zod schema (Â§10). Unit tests for the parser and the query builder.
- [x] **3.6 Paging** `Pagination`, 24 per page.
- [x] **3.7 Sold and Coming soon** `/sold` and `/coming-soon` reuse the same components with a different status. 404 when the feature is off (Â§3).
- [x] **3.8 Car page** `/inventory/[slug]`: `VehicleGallery` (thumbnails, full screen, swipe), `VehicleSpecs`, description, features, disclosures, price block, history report link. Drafts return 404.
- [x] **3.9 Car page actions** Buttons for Ask a question, Book a test drive, Call, and the payment estimate. Add the buttons and links now; the forms and calculator arrive in Phase 5.
- [x] **3.10 Similar cars** Same body type or a close price. Sold cars show the SOLD badge and similar cars instead of the action buttons (Â§13).
- [x] **3.11 Edge cases** Car not found, no results with "Clear filters", dealer with zero cars.

**Done when:** a shopper filters to SUVs under $15,000, opens a car, sees every photo on a phone, and reaches a contact action in one tap. All of it also works on the second test dealer with its own colours and cars.

---

## Phase 4: Public site, home, info pages and branding (3 to 4 days)

Goal: the whole site matches the reference, and each dealer gets their own look without code.

- [x] **4.1 Home sections** Hero (image or video, headline, buttons), search by body style, featured cars, about text, reviews, map with hours, contact strip.
- [x] **4.2 Section switches** The home page renders from `home_sections`: order and on/off (Â§12).
- [x] **4.3 Info pages** About, Our Team, Reviews, Contact, with `HoursTable`, `MapEmbed`, `ReviewList`, `TeamGrid`.
- [x] **4.4 Legal pages** Privacy and Terms from the `pages` table, rendered from Markdown safely. New dealers start from a marked template (Â§17).
- [x] **4.5 Branding** Brand colour, computed foreground, radius, font choice, logo and favicon all come from the dealer row (Â§12).
- [x] **4.6 Admin: settings** `/admin/settings` with tabs Profile, Hours, Branding, Home page, Features, Lead emails (Â§3). Contrast warning on Branding. Lead emails save to `dealer_private`.
- [x] **4.7 Admin: content** Add, edit, order and hide reviews and team members. Edit the three pages.
- [x] **4.8 Smart menu** The menu and footer links follow `features` (Â§12).

**Done when:** changing the colour, logo and a feature switch in Settings changes the public site on the next load with no deploy, and the two test dealers look clearly different.

---

## Phase 4B: Google reviews (3 to 4 days)

Goal: the dealer's Google reviews imported every week into a Customer reviews tab, where staff choose what shows on the site. Read §26 first. The tab works with hand-added reviews before Google access is approved.

- [x] **4B.1 Docs** §26, this phase, CLAUDE.md rule 6, the decisions.
- [x] **4B.2 Remove the Places version** Phase 2D's code, its settings field, its test stand-in, and a migration dropping `google_place_id`.
- [x] **4B.3 Data** Migration: the new `reviews` columns and trigger, the `dealer_private` columns with the token kept from `authenticated`, `dealers.google_maps_url`. RLS and leak tests (§26.3).
- [x] **4B.4 Customer reviews tab** `/admin/reviews`: list, filters, publish switch, bulk publish, featured with drag, add and edit manual reviews; Content > Reviews moves here (§26.6).
- [x] **4B.5 Public site** Published only, featured on the home page, the Google label and link (§26.7).
- [x] **4B.6 Connect Google** Settings > Integrations, the OAuth start and callback routes, token encryption, location pick, disconnect (§26.5).
- [x] **4B.7 Import** `lib/google`: list reviews, the sync rules (new, changed, removed, 30-day delete), Sync now, the cron route, the weekly workflow (§26.4). Unit tests with a made-up Google answer; a browser test against a local stand-in.
- [ ] **4B.8 [HUMAN]** Talal: Google Cloud project, Business Profile API access request, OAuth client and consent screen set to "In production", the four secrets in Netlify, `.env.local` and GitHub (§26.5).
- [x] **4B.9 Tests and guide** Leak tests for the new columns, browser tests for the tab, a part in `docs/dealer-guide.md`.

**Done when:** staff add a review by hand and publish it; with Google connected, Sync now brings in every review unpublished, staff publish and feature some, and the home page shows the featured ones with the Google label and link; a review deleted on Google is hidden after the next sync.

---

## Phase 4C: Classic theme (4 to 5 days)

Goal: a "Classic" preset that makes a dealer site look like nouhauto.ca, built only from our own components and stored values. Read §27 and `docs/design/classic-theme.md` first.

- [x] **4C.1 Docs** §27, this phase, the design study.
- [x] **4C.2 Font and headings** Titillium Web as a font choice (loaded only when used), two-tone section headings.
- [x] **4C.3 Header** The classic header band and menu bar, grouped dropdown menus, the floating dock (§27.1).
- [x] **4C.4 Home sections** Body-style drawings, the about photo panel, the dark search band.
- [x] **4C.5 Carousels** Featured cars and reviews, with arrows, dots, keyboard use and reduced motion.
- [x] **4C.6 Inventory** The list view with its spec table and buttons, the list/grid switch, dropdown filters above the cars (§27.2).
- [x] **4C.7 Car page** The classic layout: photo grid, spec tiles, collapsible lists, white price box.
- [x] **4C.8 The preset** "Classic" in the theme list with Nouh Auto's colours as its palette; switching away restores the default look.
- [x] **4C.9 Tests and check** Browser tests for every option, side-by-side screenshots with the reference on desktop and phone, accessibility, Lighthouse.

**Done when:** side by side on desktop and phone, the home, inventory and car pages look like the reference, and switching the preset off brings back the default theme.

---

## Phase 4D: About section settings (1 day)

Goal: the dealer sets up the home page About section in Settings > Home page. Read §28 first.

- [x] **4D.1 About section** Title with highlighted words, accent line and alignment; text; button; picture beside or behind the text with its options; live preview; contrast warning; tests.

**Done when:** every option in Settings shows on the home page and in the preview, phones stack the picture above the text, and a hard-to-read background picture is flagged.

---

## Phase 4E: Deals (1 day)

Goal: a separate Create deal page and a Deals list. Read §29 first.

- [x] **4E.1 Deals** Deal type, retail or wholesale, second buyer and Cancelled status; Create deal page; Deals table with search; Deal box with Cancel and Reopen; second buyer on the contract; tests.
- [x] **4E.2 Deal worksheet** Trade-in switch, terms of settlement, payment calculator with override, deal breakdown on Create deal; tabs (Deal, Trade in, Worksheet, Notes) on the deal page; notes editable after delivery; tests.

**Done when:** a deal is created with two buyers, shows in the list, can be cancelled and reopened, and prints both buyers on a two-page contract.

---

## Phase 5: Forms, leads and payment calculator (3 to 4 days)

Goal: every shopper action becomes a lead the dealer can see and answer.

- [x] **5.1 One lead form** `LeadForm` with its four modes and pages `/contact`, `/book-a-test-drive`, `/trade-in`, plus the car-page question form (Â§14).
- [x] **5.2 Save the lead** `submitLead` server action: validate, check the car, insert with the service client (Â§14 steps 1 to 5).
- [ ] **5.3 Email the dealer** **[HUMAN]** creates the Resend account and API key. Dealer email and shopper confirmation (Â§14 steps 6 to 8). A failed email never loses the lead. The sending domain is the dealer's: `mail.nouhauto.ca`, a subdomain of `nouhauto.ca` (DNS at GoDaddy), so the dealer's own mailboxes are not affected. Until it is verified (7.8), Resend only delivers to Talal's own address, so test with that.
- [x] **5.4 Stop spam** Honeypot and the rate limit from Â§14. Tests for both.
- [x] **5.5 Consent** Consent checkbox and privacy link on every form. `consent` is stored (Â§14, Â§17).
- [x] **5.6 Admin: leads** `/admin/leads` list with filters and the new-leads badge; lead page with status buttons, tap to call and email (Â§14).
- [x] **5.7 Calculator** `PaymentCalculator` on `/payment-calculator` and on car pages, starting from the dealer's defaults (Â§15).
- [x] **5.8 Calculator math** Pure function in `lib/finance` with the four test cases from Â§15 passing to the cent. Estimate-only note shown.
- [x] **5.9 Financing button** "Apply for financing" follows the rule in Â§12.

**Done when:** each form creates a lead row, the dealer email arrives in under a minute, the lead shows in admin, and the calculator tests pass.

---

## Phase 6: Search engines, speed and rules (2 to 3 days)

Goal: cars are easy to find on Google, pages load fast on phones, and price ads follow Ontario rules.

- [x] **6.1 Titles** Titles, descriptions and canonical URLs from data (Â§16).
- [x] **6.2 Structured data** JSON-LD for the dealership and for each car (Â§16).
- [x] **6.3 Sitemap** `sitemap.xml` and `robots.txt` per dealer (Â§16).
- [x] **6.4 Share image** Open Graph tags; the car's cover photo is its share image.
- [x] **6.5 Speed** Cache public reads with the tags in Â§8. Lazy-load images with correct sizes. Lighthouse mobile 90 or higher on home, inventory and a car page. Measured by Google PageSpeed on the Netlify address on 30 November 2026: home 97, inventory 96, car page 90.
- [x] **6.6 Access** Keyboard use, focus states, alt text, labels on every field, contrast check with both test brand colours.
- [x] **6.7 All-in price** Confirm there is one price field, the disclaimer shows under every price, and no fee fields exist (Â§17).
- [x] **6.8 Disclosures** The `disclosures` text shows near the price on the car page; `registration_note` shows in the footer (Â§17).
- [x] **6.9 Visits** `vehicle_views` migration, the view counter on car pages, and views in the admin table (Â§4.3, Â§16).

**Done when:** Lighthouse mobile is 90 or higher on the three pages (on a local production build: `pnpm build`, then `pnpm start`), Google's Rich Results test passes on a car page (paste the page HTML into the test), and shown prices follow Â§17.

---

## Phase 7: Test and launch dealer #1 (2 to 3 days)

Goal: the first dealer is live on their own domain and can run the site without help.

- [x] **7.1 Unit tests** Fill gaps: calculator, filter parser and query builder, slug builder, VIN mapping, lead validation.
- [x] **7.2 Browser test** Playwright: log in, add a car with a photo, see it on `/inventory`, mark it sold, see it on `/sold` and gone from `/inventory`.
- [x] **7.3 Security test** Re-run the leak tests (Â§5.3). Add a check that every server action calls a guard. Add basic security headers in `next.config` (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).
- [ ] **7.4 Free plans check** **[HUMAN]** Read the current limits against Â§23. No paid plan. Decide with Talal which sign in Â§23.2 would trigger an upgrade.
- [ ] **7.5 Live database** **[HUMAN]** Create one Supabase Free project and approve `supabase db push`. In its dashboard, turn off public sign-ups and edit the reset email template (Â§7). Add the environment variables in Netlify. Never run the seed script on this project.
- [x] **7.6 Real inventory** Write `scripts/create-dealer.ts` (service client, run by hand) and use it to create dealer #1, its `dealer_private` row, its template pages and its first user, with a temporary password that Talal passes in. **[HUMAN]** or dealer staff enter the cars by VIN.
- [ ] **7.7 Domain** First, test on the free Netlify address: add it to `dealer_domains` as primary, with `noindex` on (Â§23.1). **[HUMAN]** makes the production deploy and shows the dealer. After he approves: **[HUMAN]** adds the real domain (with and without `www`) in Netlify and changes the DNS records at the domain registrar; add both hostnames to `dealer_domains` with one primary. If the old site's main URLs differ from ours, ask Talal before adding redirects: they must live in the dealer's data, never in code. Keep the old hosting until the new site has run well for a few weeks.
- [ ] **7.8 Email set-up** **[HUMAN]** Verify the sending domain chosen in 5.3 in Resend with DNS records at the registrar (SPF, DKIM). The free plan allows one domain. Then set the Supabase Auth SMTP settings to Resend (Â§7). Send a test lead and a test password reset.
- [x] **7.9 Alerts** Skipped for now (Talal, 30 November 2026). Errors go to the host's logs. Original task: Sentry on server and browser, free plan only; skip it if it is not free. Uptime is covered by 7.12.
- [ ] **7.10 Training** Write `docs/dealer-guide.md`: how to add a car, add photos, mark as sold, read leads. **[HUMAN]** walks the staff through it.
- [ ] **7.11 Tell Google** **[HUMAN]** Only after the real domain is live: submit the sitemap in Search Console and update the Google Business Profile link.
- [x] **7.12 Keep-alive** A daily GitHub Actions workflow that reads one row through the Supabase REST API and requests the dealer's home page, failing if either does not answer (Â§23.1). **[HUMAN]** adds the two repository secrets.
- [x] **7.13 Weekly backup** A weekly GitHub Actions workflow that dumps the database and keeps the file as a workflow artifact (Â§23.1). The dump includes the auth users and is kept 30 days. **[HUMAN]** adds the Session pooler connection string as a secret (GitHub runners cannot reach the direct IPv6 address) and confirms the repo is private. Do one test restore into local Supabase.

**Done when:** dealer #1 is live on the test address (and on their own domain once approved), a test lead reaches the dealer's inbox, staff have added and sold a car with no help, and the keep-alive and backup jobs have each run once.

---

## Phase 8: Dealer #2 and the platform admin (2 to 3 days)

**Not now.** Start this phase only when a second dealer signs.

Goal: prove that a new dealer needs settings only, not new code.

- [ ] **8.1 Platform admin** **[HUMAN]** inserts Talal's row in `platform_admins`. `/platform` on `PLATFORM_HOST`: login, dealer list, dealer page with domains, users and the active switch (Â§3). Every action calls `requirePlatformAdmin()` and uses the service client.
- [ ] **8.2 New dealer wizard** `/platform/dealers/new`: creates `dealers` and `dealer_private` rows with default settings, the three template pages and default home sections, then the first user.
- [ ] **8.3 Connect a domain** Add hostnames to `dealer_domains` from the dealer page. **[HUMAN]** adds the domain in Netlify and sets DNS.
- [ ] **8.4 Onboard dealer #2** **[HUMAN]** Use only the wizard and `/admin/settings`. List every place code had to change in `docs/DECISIONS.md`, then fix each one.
- [ ] **8.5 Checklist** Write `docs/onboarding-checklist.md`: logo, colours, hours, domain access, photos, financing link, registration note, lead emails.
- [ ] **8.6 Usage view** Per dealer on `/platform/dealers`: number of cars by status, photo storage (sum of `bytes`), leads in the last 30 days.

**Done when:** a new dealer goes from signed to live in under 2 hours with no code change.

---

## Phase 9: later

Not planned. See SPEC Â§21. Build one of these only when Talal asks for it by name.
