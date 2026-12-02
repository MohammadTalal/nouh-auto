# Dealer Website Platform

One Next.js app and one Supabase database that serve many car-dealer websites.
Each dealer gets a public site (inventory, car pages, forms) and an admin at `/admin`
(add, edit, remove and mark cars as sold). A new dealer must need new rows and a
domain, never new code.

## Read these first

- `docs/SPEC.md` is the source of truth: schema, routes, rules, component inputs.
- `docs/PLAN.md` is the work list: phases and subtasks with checkboxes.

## How to work

1. Work on one phase at a time, in order. Do not start the next phase until asked.
2. Before a subtask, read the SPEC sections it points to.
3. After each subtask: run `pnpm check`, tick its box in `docs/PLAN.md`, and commit
   with the subtask id first in the message (example: `2.3 VIN decode step`).
4. At the end of a phase: prove the "Done when" line, write a short summary of what
   was built and what to test by hand, then stop.
5. Subtasks marked **[HUMAN]** need Talal (accounts, keys, DNS, design choices).
   Say exactly what you need and stop. Never invent or stub a secret.
6. If the SPEC is unclear, ask. If it conflicts with a library's current official
   docs, follow the docs and log it in `docs/DECISIONS.md` (date, what, why).
   Never change the schema or a rule below without logging it.
7. Library APIs move. Check the current docs for Next.js, Supabase, Tailwind and
   shadcn/ui before using an API from memory.

## Stack

- Next.js 16 (App Router, `proxy.ts`, Cache Components) + TypeScript (strict)
- Tailwind CSS + shadcn/ui
- Supabase: Postgres with Row Level Security, Auth, Storage (`@supabase/ssr`)
- React Hook Form + Zod
- Resend (email), NHTSA vPIC (VIN decode), Sentry (errors)
- Vitest (unit, RLS) + Playwright (browser)
- pnpm, hosted on Netlify

Use the latest stable version of each. Keep dependencies few: add one only when it
clearly saves work, and say why in the commit message.

## For now: free plans, one dealer

The first goal is a test with one dealer (Nouh Auto) at $0 a month. See SPEC §23.

- Use only free plans: Netlify Free, Supabase Free, Resend Free. Never turn on a
  paid plan or add-on. If a free limit blocks the work, stop and tell Talal.
- A production deploy on Netlify costs credits. Deploy Previews and branch
  deploys cost nothing. Make a production deploy only when Talal asks.
- Develop and test against local Supabase. There is one cloud database, created
  in Phase 7. Never run the seed script against it.
- Keep the code host-neutral: standard Next.js only. No Vercel-only or
  Netlify-only packages or APIs unless a task needs one and it is logged.
- The build must not need a database. Pages read data at request time.
- All file storage calls go through `lib/storage`, so photos can move to another
  service later without touching components.
- Still build it for many dealers (rules below). It costs nothing extra.
  Phase 8 waits until a second dealer signs.
- Ignore any PDF in `docs/`. The Markdown files are the source of truth.

## Commands

```bash
pnpm dev          # start the app (dealer1.localhost:3000, dealer2.localhost:3000)
pnpm check        # lint + typecheck + pnpm test; needs local Supabase running; must pass before every commit
pnpm lint
pnpm typecheck    # tsc --noEmit
pnpm test         # vitest run (unit + RLS tests, needs local Supabase running)
pnpm test:e2e     # playwright test
pnpm db:start     # supabase start (local stack, needs Docker)
pnpm db:reset     # supabase db reset, then run supabase/seed.ts
pnpm db:new NAME  # supabase migration new NAME
pnpm db:types     # regenerate lib/db/types.ts from the local database
```

Create these scripts in Phase 0. `supabase db push` to a remote project is
**[HUMAN]**: ask first.

## Folder layout

```
proxy.ts                 hostname -> dealer, rewrite to app/[dealer]/..., session refresh for admin
app/
  [dealer]/              internal segment set by proxy.ts; never part of a public URL
    (site)/              public pages
    admin/               dealer admin
  platform/              Talal's admin, only on PLATFORM_HOST
components/
  ui/                    shadcn/ui parts
  vehicle/               VehicleCard, VehicleGallery, VehicleSpecs, PriceBlock, StatusBadge
  inventory/             FilterPanel, SortSelect, Pagination
  forms/                 LeadForm, PaymentCalculator
  site/                  HoursTable, MapEmbed, ReviewList, TeamGrid, Markdown, home sections
  layout/                SiteHeader, SiteFooter, AdminShell
  admin/                 VehicleForm, PhotoUploader, VehicleTable, LeadTable, SettingsForm
lib/
  tenant/                hostname lookup
  auth/                  requireDealerMember, requirePlatformAdmin
  supabase/              public, session, browser and service clients
  storage/               the only place that uploads, deletes or builds file URLs
  db/                    every database query lives here, typed
  validation/            Zod schemas shared by browser and server
  inventory/             filter parsing, slug builder, price display
  finance/               payment calculator math
  vin/                   vPIC call and field mapping
  email/                 Resend templates and send
supabase/
  migrations/            SQL files; the only way the schema changes
  seed.ts
scripts/                 one-off admin scripts run by Talal (create a dealer, add a user)
.github/workflows/       keep-alive and weekly backup (Phase 7)
tests/                   unit, rls, e2e
docs/                    SPEC.md, PLAN.md, DECISIONS.md, design/
```

## Rules that must never break

1. **No dealer details in code.** No dealer name, colour, phone, address or text in
   a component or page. It all comes from the dealer's row.
2. **Every table has `dealer_id` and Row Level Security.** The database keeps
   dealers apart; app code alone is not trusted to.
3. **Never take `dealerId` from the browser.** Get the dealer from the route
   (set by `proxy.ts` from the hostname), then check the user is a member.
4. **Every server action and route handler checks auth itself**, first line, with
   a guard from `lib/auth`. `proxy.ts` does not protect them. Every admin page
   calls the guard too: a guard in a layout does not stop the page rendering.
5. **Queries live in `lib/db` only.** Pages call `lib/db`; components get data as
   props and never fetch. One exception: the view counter (SPEC §16).
6. **The secret key is used only in:** the lead-submit action, the
   accept-invitation action (after it has matched the invitation's secret),
   `/platform` actions (after `requirePlatformAdmin()`), the Google reviews cron
   route (after it matched `CRON_SECRET`) and Sync now action (after
   `requireDealerMember()`), `supabase/seed.ts`,
   test set-up in `tests/`, and one-off scripts in `scripts/` that Talal runs
   by hand. Nowhere else.
7. **Every cache entry carries the dealer.** Tags and keys include the dealer id.
   Never cache by path alone. Never cache anything that reads cookies.
8. **One Zod schema per form**, used in the browser and again on the server.
   The server always validates again.
9. **Schema changes only through a new migration file.** Never edit a migration
   that has been applied.
10. **Money is integer cents. Distance is integer kilometres.** Rates are basis
    points (1300 = 13.00%).
11. **One price field, all-in.** No separate fee fields (Ontario rule, SPEC §17).
12. **No secrets in the repo.** `.env*` files are git-ignored. Only
    `NEXT_PUBLIC_*` values may reach the browser.
13. **No invented content for a live dealer.** Sample cars, reviews and people
    exist only in seed data for the two test dealers.

## Code conventions

- Server Components by default. Add `'use client'` only for state or browser APIs.
- Mutations are server actions: guard, validate, call `lib/db`, update cache tags,
  return a typed result (`{ ok: true, data }` or `{ ok: false, error }`).
- No `any`. Use the generated database types and Zod-inferred types.
- Colours come from CSS variables only (`bg-brand`, `text-brand-foreground`).
  No hex values in components.
- Mobile first. Tap targets at least 44 px. Every image has `alt`, `width`, `height`.
- Error messages for users are short and plain. Log details to Sentry, not the screen.
- Write the test with the feature: unit tests for `lib/finance`, `lib/inventory`
  and `lib/vin`; an RLS test for every new table.

## Do not

- Build anything from "Out of scope" (SPEC §21) or Phase 9.
- Start a paid service or a free trial of one, change DNS, make a production
  deploy, or push to a remote database without asking.
- Add analytics scripts, trackers or third-party embeds beyond the map and the
  dealer's own financing link.
