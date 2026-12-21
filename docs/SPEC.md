# SPEC: Dealer Website Platform

This file says exactly what to build. `docs/PLAN.md` says in what order.
Reference site for features and page names: https://www.nouhauto.ca/

If this file and a library's current official docs disagree about an API, follow
the docs and log the change in `docs/DECISIONS.md`.

## 1. Roles and scope

| Role           | Who                                        | Can do                                         |
| -------------- | ------------------------------------------ | ---------------------------------------------- |
| Shopper        | Anyone, no login                           | Browse cars, send forms, use the calculator    |
| Dealer staff   | Row in `dealer_users` (`owner` or `staff`) | Everything under `/admin` for their own dealer |
| Platform admin | Row in `platform_admins` (Talal)           | Everything under `/platform`                   |

In v1, `owner` and `staff` can do the same things. The role is stored for later.
There is no public sign-up. Platform admin creates dealer users.

## 2. Tenancy and routing

One deployment serves every dealer. The hostname decides the dealer.

### 2.1 What `proxy.ts` does, in order

1. Read the `host` header. Lowercase it and strip the port.
2. Skip `/_next/*`, static files and `/favicon.ico` style assets.
3. If host equals `PLATFORM_HOST`: allow only `/platform/*`. Redirect `/` to
   `/platform`. Everything else is a 404. Do not rewrite.
4. Otherwise look the host up in `dealer_domains` (joined to an active dealer).
   Cache the lookup in memory for 60 seconds. This is the only cache for
   hostname lookups, so a domain change can take up to a minute to show.
   - Not found, and `DEFAULT_DEALER_SLUG` is set: use that dealer. Set this variable
     only for local work and preview deploys, never for the production deploy.
   - Not found otherwise: respond 404.
   - Found but `is_primary` is false: 308 redirect to the primary hostname, same path and query.
5. Rewrite `/{path}` to `/{dealerSlug}/{path}`. The slug never shows in the browser.
6. Only for paths under `/admin` and `/platform`: refresh the Supabase session
   cookies as the Supabase SSR guide shows. Do not read or set auth cookies on
   public pages, so public responses stay cacheable.

Because step 5 always adds the prefix from the hostname, a visitor on Dealer A's
domain can never reach Dealer B's pages by typing a path.

### 2.2 Local development

- `dealer1.localhost:3000` and `dealer2.localhost:3000` map to the two seed dealers.
- `platform.localhost` is `PLATFORM_HOST` locally (open it at `platform.localhost:3000`).
- If a browser does not resolve `*.localhost`, add the three names to the hosts
  file (`C:\Windows\System32\drivers\etc\hosts` on Windows, `/etc/hosts` elsewhere).
- To test on a real phone, open the computer's LAN address (for example
  `http://192.168.1.20:3000`) with `DEFAULT_DEALER_SLUG` set, and point
  `NEXT_PUBLIC_SUPABASE_URL` at the same LAN address so uploads work.

### 2.3 App folder

```
app/
  [dealer]/
    layout.tsx                  load dealer by slug, set theme variables, 404 if missing
    (site)/
      layout.tsx                SiteHeader + SiteFooter
      page.tsx                  home
      inventory/page.tsx
      inventory/[slug]/page.tsx
      sold/page.tsx
      coming-soon/page.tsx
      book-a-test-drive/page.tsx
      trade-in/page.tsx
      payment-calculator/page.tsx
      about/page.tsx
      team/page.tsx
      reviews/page.tsx
      contact/page.tsx
      privacy/page.tsx
      terms/page.tsx
    admin/
      login/page.tsx
      reset-password/page.tsx
      (protected)/layout.tsx    requireDealerMember(), AdminShell
      (protected)/...           see section 3
    sitemap.xml/route.ts
    robots.txt/route.ts
  platform/                     see section 3
```

## 3. Routes

Public URLs, as the shopper sees them on the dealer's domain:

| URL                                        | Page                          | Shown when            |
| ------------------------------------------ | ----------------------------- | --------------------- |
| `/`                                        | Home                          | always                |
| `/inventory`                               | Available cars, filters, sort | always                |
| `/inventory/[slug]`                        | Car page                      | car is not a draft    |
| `/sold`                                    | Sold cars                     | `features.sold`       |
| `/coming-soon`                             | Coming soon cars              | `features.comingSoon` |
| `/book-a-test-drive`                       | Test drive form               | `features.testDrive`  |
| `/trade-in`                                | Trade-in form                 | `features.tradeIn`    |
| `/payment-calculator`                      | Calculator                    | `features.calculator` |
| `/about`, `/contact`, `/privacy`, `/terms` | Info pages                    | always                |
| `/team`                                    | Our Team                      | `features.team`       |
| `/reviews`                                 | Reviews                       | `features.reviews`    |
| `/sitemap.xml`, `/robots.txt`              | For search engines            | always                |

A page whose feature is off returns 404 and is left out of the menu and sitemap.

Dealer admin, on the dealer's domain:

| URL                                                                     | Page                                                                  |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `/admin`                                                                | Redirect to `/admin/inventory`                                        |
| `/admin/login`, `/admin/reset-password`                                 | Auth                                                                  |
| `/admin/inventory`                                                      | Table of all cars                                                     |
| `/admin/inventory/new`                                                  | Add car                                                               |
| `/admin/inventory/[id]`                                                 | Edit car, photos, status                                              |
| `/admin/leads`, `/admin/leads/[id]`                                     | Leads                                                                 |
| `/admin/settings`                                                       | Tabs: Profile, Hours, Branding, Home page, Features, Lead emails      |
| `/admin/team`                                                           | Who has access, invite by email, remove staff, withdraw an invitation |
| `/admin/invite/{secret}`                                                | No session needed: the invited person chooses a password              |
| `/admin/customers`, `/admin/sales`                                      | Customers and the used vehicle sales contract (§24)                   |
| `/admin/content/reviews`, `/admin/content/team`, `/admin/content/pages` | Content                                                               |

Settings tabs: Profile holds contact details, address, socials and the
registration note. Features holds the switches, the financing link, the
calculator defaults (tax, rate, term) and the price disclaimer.

Platform admin, only on `PLATFORM_HOST`:

| URL                      | Page                          |
| ------------------------ | ----------------------------- |
| `/platform/login`        | Auth                          |
| `/platform/dealers`      | List dealers with usage       |
| `/platform/dealers/new`  | New dealer wizard             |
| `/platform/dealers/[id]` | Domains, users, active switch |

There are no public API routes. All changes go through server actions.

## 4. Data model

Twelve tables. Conventions: `uuid` keys, `timestamptz`, money in integer cents,
rates in basis points, distance in kilometres.

Split into migrations in this order: (1) schema, enums, dealer tables;
(2) content tables; (3) grants and RLS; (4) storage; (5) `vehicle_views` in Phase 6.

### 4.1 Schema, enums, dealer tables

```sql
create schema if not exists private;

create type public.vehicle_status as enum ('draft', 'coming_soon', 'available', 'sold');
create type public.dealer_role as enum ('owner', 'staff');
create type public.lead_type as enum ('contact', 'vehicle_inquiry', 'test_drive', 'trade_in');
create type public.lead_status as enum ('new', 'contacted', 'closed');

create or replace function private.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.dealers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  legal_name text,
  registration_note text,
  phone text,
  email text,
  address_line text,
  city text,
  province text,
  postal_code text,
  country text not null default 'CA',
  map_embed_url text,
  timezone text not null default 'America/Toronto',
  logo_path text,
  favicon_path text,
  hero_image_path text,
  hero_video_url text,
  hero_headline text,
  hero_subheadline text,
  about_blurb text,
  theme jsonb not null default '{}'::jsonb,
  hours jsonb not null default '[]'::jsonb,
  socials jsonb not null default '{}'::jsonb,
  features jsonb not null default '{}'::jsonb,
  home_sections jsonb not null default '[]'::jsonb,
  financing_url text,
  tax_rate_bps integer not null default 1300 check (tax_rate_bps between 0 and 3000),
  default_interest_rate_bps integer not null default 799 check (default_interest_rate_bps between 0 and 5000),
  default_term_months integer not null default 60 check (default_term_months between 6 and 120),
  price_disclaimer text not null default 'Plus HST and licensing.',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger dealers_set_updated_at
before update on public.dealers
for each row execute function private.set_updated_at();

create or replace function private.protect_dealer_columns()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('anon', 'authenticated')
     and (new.slug is distinct from old.slug or new.is_active is distinct from old.is_active) then
    raise exception 'slug and is_active can only be changed by the platform';
  end if;
  return new;
end;
$$;

create trigger dealers_protect_columns
before update on public.dealers
for each row execute function private.protect_dealer_columns();

create table public.dealer_private (
  dealer_id uuid primary key references public.dealers (id) on delete cascade,
  lead_emails text[] not null default '{}',
  internal_notes text,
  updated_at timestamptz not null default now()
);

create trigger dealer_private_set_updated_at
before update on public.dealer_private
for each row execute function private.set_updated_at();

create table public.dealer_domains (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (id) on delete cascade,
  hostname text not null unique check (hostname = lower(hostname)),
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index dealer_domains_one_primary
on public.dealer_domains (dealer_id) where is_primary;

create table public.dealer_users (
  dealer_id uuid not null references public.dealers (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.dealer_role not null default 'staff',
  created_at timestamptz not null default now(),
  primary key (dealer_id, user_id)
);

create index dealer_users_user_idx on public.dealer_users (user_id);

create table public.platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
```

`dealer_private` holds settings shoppers must not read (the emails that receive
leads). `dealers` is readable by anyone, so nothing private goes there.

### 4.2 Content tables

```sql
create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (id) on delete cascade,
  status public.vehicle_status not null default 'draft',
  slug text not null,
  stock_number text not null,
  vin text check (vin is null or vin ~ '^[A-HJ-NPR-Z0-9]{17}$'),
  year integer not null check (year between 1900 and 2100),
  make text not null,
  model text not null,
  trim text,
  body_type text,
  odometer_km integer check (odometer_km >= 0),
  exterior_color text,
  interior_color text,
  transmission text,
  drivetrain text,
  fuel_type text,
  engine text,
  cylinders integer,
  doors integer,
  seats integer,
  fuel_city_l100km numeric(4, 1),
  fuel_hwy_l100km numeric(4, 1),
  price_cents integer check (price_cents >= 0),
  special_price_cents integer check (special_price_cents >= 0),
  effective_price_cents integer generated always as (coalesce(special_price_cents, price_cents)) stored,
  call_for_price boolean not null default false,
  is_featured boolean not null default false,
  description text,
  features text[] not null default '{}',
  disclosures text,
  history_report_url text,
  published_at timestamptz,
  sold_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, dealer_id),
  unique (dealer_id, stock_number),
  unique (dealer_id, slug),
  check (special_price_cents is null or price_cents is null or special_price_cents < price_cents),
  check (status <> 'available' or call_for_price or price_cents is not null)
);

create index vehicles_dealer_status_idx on public.vehicles (dealer_id, status);
create index vehicles_dealer_make_model_idx on public.vehicles (dealer_id, make, model);
create index vehicles_dealer_price_idx on public.vehicles (dealer_id, effective_price_cents);

create trigger vehicles_set_updated_at
before update on public.vehicles
for each row execute function private.set_updated_at();

create table public.vehicle_photos (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null,
  dealer_id uuid not null references public.dealers (id) on delete cascade,
  path_full text not null,
  path_thumb text not null,
  width integer not null,
  height integer not null,
  bytes integer not null default 0,
  sort_order integer not null default 0,
  alt text,
  created_at timestamptz not null default now(),
  foreign key (vehicle_id, dealer_id) references public.vehicles (id, dealer_id) on delete cascade
);

create index vehicle_photos_vehicle_idx on public.vehicle_photos (vehicle_id, sort_order);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (id) on delete cascade,
  type public.lead_type not null,
  status public.lead_status not null default 'new',
  vehicle_id uuid references public.vehicles (id) on delete set null,
  name text not null,
  email text,
  phone text,
  message text,
  details jsonb not null default '{}'::jsonb,
  consent boolean not null default false,
  source_url text,
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (email is not null or phone is not null)
);

create index leads_dealer_created_idx on public.leads (dealer_id, created_at desc);
create index leads_dealer_status_idx on public.leads (dealer_id, status);
create index leads_rate_limit_idx on public.leads (dealer_id, ip_hash, created_at);

create trigger leads_set_updated_at
before update on public.leads
for each row execute function private.set_updated_at();

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (id) on delete cascade,
  author text not null,
  rating smallint check (rating between 1 and 5),
  body text not null,
  source text,
  review_date date,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create index reviews_dealer_idx on public.reviews (dealer_id, sort_order);

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (id) on delete cascade,
  name text not null,
  title text,
  photo_path text,
  email text,
  phone text,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create index team_members_dealer_idx on public.team_members (dealer_id, sort_order);

create table public.pages (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (id) on delete cascade,
  key text not null check (key in ('about', 'privacy', 'terms')),
  title text not null,
  content_md text not null default '',
  updated_at timestamptz not null default now(),
  unique (dealer_id, key)
);

create trigger pages_set_updated_at
before update on public.pages
for each row execute function private.set_updated_at();
```

Allowed values for the text fields are checked in Zod, not in the database, so
new values need no migration. Keep them in `lib/validation/constants.ts`:

| Field          | Values                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------ |
| `body_type`    | `sedan`, `coupe`, `hatchback`, `wagon`, `convertible`, `suv`, `minivan`, `van`, `truck`, `other` |
| `transmission` | `automatic`, `manual`, `cvt`, `other`                                                            |
| `drivetrain`   | `fwd`, `rwd`, `awd`, `4wd`                                                                       |
| `fuel_type`    | `gasoline`, `diesel`, `hybrid`, `plug_in_hybrid`, `electric`, `other`                            |

Store `make` and `model` in a clean display form (for example `Honda`, `CR-V`)
so filters can match exactly. For the same reason, colours are picked from a
fixed colour list and the `features` checklist from a fixed feature list, both
in the same constants file.

### 4.3 View counts (Phase 6)

```sql
create table public.vehicle_views (
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  dealer_id uuid not null references public.dealers (id) on delete cascade,
  day date not null default current_date,
  views integer not null default 0,
  primary key (vehicle_id, day)
);

create index vehicle_views_dealer_day_idx on public.vehicle_views (dealer_id, day);

create or replace function public.increment_vehicle_view(p_vehicle_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dealer uuid;
begin
  select v.dealer_id into v_dealer
  from public.vehicles v
  where v.id = p_vehicle_id and v.status <> 'draft';

  if v_dealer is null then
    return;
  end if;

  insert into public.vehicle_views (vehicle_id, dealer_id, day, views)
  values (p_vehicle_id, v_dealer, current_date, 1)
  on conflict (vehicle_id, day)
  do update set views = public.vehicle_views.views + 1;
end;
$$;

revoke all on function public.increment_vehicle_view(uuid) from public;
grant execute on function public.increment_vehicle_view(uuid) to anon, authenticated;

alter table public.vehicle_views enable row level security;
revoke all on public.vehicle_views from anon, authenticated;
grant all on public.vehicle_views to service_role;
grant select on public.vehicle_views to authenticated;

create policy vehicle_views_member_read on public.vehicle_views
for select to authenticated
using (private.is_dealer_member(dealer_id));
```

## 5. Security rules

### 5.1 Helpers, grants and policies

```sql
create or replace function private.is_dealer_member(target_dealer uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.dealer_users du
    where du.dealer_id = target_dealer
      and du.user_id = (select auth.uid())
  );
$$;

create or replace function private.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.platform_admins pa
    where pa.user_id = (select auth.uid())
  );
$$;

grant usage on schema private to anon, authenticated;
grant execute on function private.is_dealer_member(uuid) to anon, authenticated;
grant execute on function private.is_platform_admin() to anon, authenticated;

alter table public.dealers enable row level security;
alter table public.dealer_private enable row level security;
alter table public.dealer_domains enable row level security;
alter table public.dealer_users enable row level security;
alter table public.platform_admins enable row level security;
alter table public.vehicles enable row level security;
alter table public.vehicle_photos enable row level security;
alter table public.leads enable row level security;
alter table public.reviews enable row level security;
alter table public.team_members enable row level security;
alter table public.pages enable row level security;

-- start from nothing, then grant only what is listed
revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;

grant select on public.dealers, public.dealer_domains, public.vehicles,
  public.vehicle_photos, public.reviews, public.team_members, public.pages
  to anon, authenticated;
grant select on public.dealer_private, public.dealer_users, public.platform_admins,
  public.leads to authenticated;
grant update on public.dealers, public.dealer_private to authenticated;
grant insert, update, delete on public.vehicles, public.vehicle_photos,
  public.reviews, public.team_members, public.pages to authenticated;
grant update, delete on public.leads to authenticated;

create policy dealers_public_read on public.dealers
for select to anon, authenticated
using (is_active);

create policy dealers_member_read on public.dealers
for select to authenticated
using (private.is_dealer_member(id));

create policy dealers_member_update on public.dealers
for update to authenticated
using (private.is_dealer_member(id))
with check (private.is_dealer_member(id));

create policy dealer_private_member_read on public.dealer_private
for select to authenticated
using (private.is_dealer_member(dealer_id));

create policy dealer_private_member_update on public.dealer_private
for update to authenticated
using (private.is_dealer_member(dealer_id))
with check (private.is_dealer_member(dealer_id));

create policy dealer_domains_public_read on public.dealer_domains
for select to anon, authenticated
using (true);

create policy dealer_users_read on public.dealer_users
for select to authenticated
using (user_id = (select auth.uid()) or private.is_dealer_member(dealer_id));

create policy platform_admins_read_self on public.platform_admins
for select to authenticated
using (user_id = (select auth.uid()));

create policy vehicles_public_read on public.vehicles
for select to anon, authenticated
using (status <> 'draft');

create policy vehicles_member_all on public.vehicles
for all to authenticated
using (private.is_dealer_member(dealer_id))
with check (private.is_dealer_member(dealer_id));

create policy vehicle_photos_read on public.vehicle_photos
for select to anon, authenticated
using (
  exists (
    select 1 from public.vehicles v
    where v.id = vehicle_photos.vehicle_id
  )
);

create policy vehicle_photos_member_all on public.vehicle_photos
for all to authenticated
using (private.is_dealer_member(dealer_id))
with check (private.is_dealer_member(dealer_id));

create policy leads_member_read on public.leads
for select to authenticated
using (private.is_dealer_member(dealer_id));

create policy leads_member_update on public.leads
for update to authenticated
using (private.is_dealer_member(dealer_id))
with check (private.is_dealer_member(dealer_id));

create policy leads_member_delete on public.leads
for delete to authenticated
using (private.is_dealer_member(dealer_id));

create policy reviews_public_read on public.reviews
for select to anon, authenticated
using (is_published);

create policy reviews_member_all on public.reviews
for all to authenticated
using (private.is_dealer_member(dealer_id))
with check (private.is_dealer_member(dealer_id));

create policy team_members_public_read on public.team_members
for select to anon, authenticated
using (is_published);

create policy team_members_member_all on public.team_members
for all to authenticated
using (private.is_dealer_member(dealer_id))
with check (private.is_dealer_member(dealer_id));

create policy pages_public_read on public.pages
for select to anon, authenticated
using (true);

create policy pages_member_all on public.pages
for all to authenticated
using (private.is_dealer_member(dealer_id))
with check (private.is_dealer_member(dealer_id));
```

### 5.2 What the rules mean

- Shoppers can read active dealers, hostnames, non-draft cars and their photos,
  published reviews and team, and pages. Nothing else.
- Staff can read and change rows of their own dealer only.
- Nobody inserts a lead through the public API. The lead-submit action inserts
  with the secret key after validation and rate limiting (section 14).
- `dealer_domains`, `dealer_users`, `platform_admins` and new `dealers` rows are
  written only by `/platform` actions with the secret key.

### 5.3 Leak test (automated, required)

With two seed dealers A and B, signed in as a Dealer A user, each of these must
return zero rows or an error: select B's drafts, B's leads, B's `dealer_private`;
update or delete a B vehicle; insert a vehicle with B's `dealer_id`; insert a photo
row for a B vehicle; upload or delete a file under B's storage folder.
As an anonymous user: select any draft, any lead, any `dealer_private` row; insert
a lead; write any table.

## 6. Storage and photos

```sql
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('vehicle-photos', 'vehicle-photos', true, 5242880, array['image/webp', 'image/jpeg']),
  ('dealer-assets', 'dealer-assets', true, 5242880, array['image/webp', 'image/jpeg', 'image/png', 'image/svg+xml'])
on conflict (id) do nothing;

create policy storage_dealer_members_read on storage.objects
for select to authenticated
using (
  bucket_id in ('vehicle-photos', 'dealer-assets')
  and private.is_dealer_member(((storage.foldername(name))[1])::uuid)
);

create policy storage_dealer_members_insert on storage.objects
for insert to authenticated
with check (
  bucket_id in ('vehicle-photos', 'dealer-assets')
  and private.is_dealer_member(((storage.foldername(name))[1])::uuid)
);

create policy storage_dealer_members_update on storage.objects
for update to authenticated
using (
  bucket_id in ('vehicle-photos', 'dealer-assets')
  and private.is_dealer_member(((storage.foldername(name))[1])::uuid)
);

create policy storage_dealer_members_delete on storage.objects
for delete to authenticated
using (
  bucket_id in ('vehicle-photos', 'dealer-assets')
  and private.is_dealer_member(((storage.foldername(name))[1])::uuid)
);
```

Paths:

- `vehicle-photos/{dealer_id}/{vehicle_id}/{photo_id}-full.{ext}`
- `vehicle-photos/{dealer_id}/{vehicle_id}/{photo_id}-thumb.{ext}`
- `dealer-assets/{dealer_id}/logo-{version}.{ext}`, `favicon-{version}.{ext}`,
  `hero-{version}.{ext}`, `team/{id}-{version}.{ext}`. `{version}` is the upload
  time, so a replaced file gets a new name. Delete the old file after the new
  path is saved.

Photo upload, in the browser:

1. Accept JPEG, PNG, WebP and iPhone photos. Respect the photo's rotation.
   HEIC works only where the browser can decode it; otherwise show "This photo
   type is not supported. Please use JPEG." Add no library for it.
2. Make two sizes: full (longest side 1600 px) and thumb (480 px wide).
3. Encode as WebP at quality 0.8. Some browsers cannot make WebP from a canvas
   and return another type. Check the result's type; if it is not WebP, encode
   JPEG at 0.82 and use the `.jpg` extension.
4. Upload both files straight to storage with the user's session
   (`browserClient()`, section 8), three at a time, with a progress bar per
   photo and a retry button on failure.
5. After both files land, a server action inserts the `vehicle_photos` row with
   `width`, `height`, `bytes` (both files) and the next `sort_order`, and
   refreshes the cache tags.

The cover photo is the row with the lowest `sort_order`. Up to 30 photos per car.
Deleting a photo or a car deletes its files too.

File names are unique and never reused, so upload every file with a one-year
cache header. All uploads, deletes and URL building go through `lib/storage`.

Showing photos: use the stored sizes directly with `srcset` (thumb and full).
Do not use an on-the-fly image resizing service: set `images.unoptimized` in
`next.config`. Always set `width` and `height`.
Lists and cards load thumbnails only. The gallery loads the full-size file only
for the photo on screen and its neighbours; the rest stay thumbnails until opened.
Photo downloads count against a monthly limit on the free plan (section 23).

Buckets are public, so a draft car's photo can be opened by someone who has the
exact file URL. That is accepted for v1.

## 7. Auth

- Email and password with Supabase Auth, cookie sessions through `@supabase/ssr`.
- Check the user on the server with `supabase.auth.getClaims()`. Never use
  `getSession()` to decide access.
- Login at `/admin/login`: after sign-in, check membership of this dealer. If the
  user is not a member, sign out and show the same "Wrong email or password".
- Password reset uses a 6-digit emailed code, not a link, so no per-domain
  redirect set-up is needed: `resetPasswordForEmail(email)`, then
  `verifyOtp({ email, token, type: 'recovery' })`, then `updateUser({ password })`.
  Always show the same message whether the email exists or not.
- Guards in `lib/auth`:
  - `requireDealerMember(dealerSlug)` returns `{ userId, dealer, role }` or redirects to `/admin/login`.
  - `requirePlatformAdmin()` returns `{ userId }` or redirects to `/platform/login`.
- Every server action calls a guard on its first line.

**Team invitations.** A member invites a person by email on `/admin/team`.
The invitation is a row in `dealer_invites` (dealer, lower-case email, a hash
of a random secret, who invited, expiry after 7 days, when it was used). The
secret is only in the link `/admin/invite/{secret}`, which is emailed and also
shown once to the inviter. That page needs no session: for a link that is still
open it shows the dealer's name and the invited email and asks for a password.
The accept action then creates the account with the secret key (CLAUDE.md
rule 6), adds it to `dealer_users` as `staff`, marks the invitation used and
signs the person in. If the email already has an account, the password typed
must be that account's own: an invitation never changes a password. A link
works once and only on its own dealer's hostname. `/admin/team` also lists the
team (`dealer_team` function), lets a member withdraw an open invitation and
remove staff. The database refuses to remove an owner or oneself.

**[HUMAN]** in the Supabase dashboard: turn off public sign-ups, and change the
"Reset password" email template to show the code (`{{ .Token }}`). Also set the
Auth SMTP settings to Resend (PLAN 7.8): Supabase's built-in email only reaches
project team members, so dealer staff would never get the code. Locally, emails
land in the Supabase mail inbox and need no set-up.

## 8. Data access and caching

Four Supabase clients in `lib/supabase`:

| Client            | Key                                        | Used for                                                                  |
| ----------------- | ------------------------------------------ | ------------------------------------------------------------------------- |
| `publicClient()`  | publishable, no cookies                    | Cached public reads                                                       |
| `sessionClient()` | publishable + user cookies                 | Everything under `/admin`; RLS applies as the user                        |
| `browserClient()` | publishable + user cookies, in the browser | Only photo and asset uploads (through `lib/storage`) and the view counter |
| `serviceClient()` | secret, server only                        | Only the places listed in `CLAUDE.md` rule 6                              |

Functions in `lib/db` (names can vary, the split cannot):

- Public, cached: `getDealerBySlug`, `getDealerByHostname`, `listVehicles`,
  `getFacets`, `getVehicleBySlug`, `listFeaturedVehicles`, `listSimilarVehicles`,
  `listReviews`, `listTeam`, `getPage`.
- Admin, never cached: `adminListVehicles`, `adminGetVehicle`, `createVehicle`,
  `updateVehicle`, `setVehicleStatus`, `deleteVehicle`, photo functions,
  `adminListLeads`, `setLeadStatus`, settings and content functions.
- Service: `createLead`, `platformCreateDealer`, `platformAddDomain`, `platformCreateUser`.

Caching uses Next.js Cache Components (`'use cache'`, `cacheTag`, `cacheLife`).
Cached functions take `dealerId` as an argument and must not read cookies or headers.

| Tag                               | Covers                           | Refresh after                 |
| --------------------------------- | -------------------------------- | ----------------------------- |
| `dealer:{id}`                     | Dealer row and settings          | Settings saved                |
| `dealer:{id}:vehicles`            | Lists, facets, featured, similar | Any car or photo change       |
| `dealer:{id}:vehicle:{vehicleId}` | One car page                     | That car or its photos change |
| `dealer:{id}:content`             | Reviews, team, pages             | Content saved                 |

`getDealerByHostname` is the exception: `proxy.ts` calls it and keeps the result
in memory for 60 seconds (section 2.1). It has no cache tag.

After an admin change, refresh the matching tags in the same server action so
the public site is correct on the next request. Cache lifetime is one hour as a
safety net.

## 9. Vehicles: status, slug, price

### 9.1 Status

| Status        | Public | Shows on                              |
| ------------- | ------ | ------------------------------------- |
| `draft`       | no     | admin only                            |
| `coming_soon` | yes    | `/coming-soon`, car page              |
| `available`   | yes    | `/inventory`, home featured, car page |
| `sold`        | yes    | `/sold`, car page                     |

Any status can change to any other, with these rules in `setVehicleStatus`:

- To `available`: needs a price or `call_for_price`. Set `published_at` if empty.
  Warn (do not block) when there are no photos.
- To `sold`: set `sold_at = now()`.
- From `sold` to anything else: clear `sold_at`.

"Mark as sold" and "Undo sold" are one click each, from the table and the edit page.
Deleting needs a confirm dialog. If the car is `available`, the dialog also offers
"Mark as sold instead".

### 9.2 Slug

`{year}-{make}-{model}-{trim}-{stock_number}`, lowercased, non-alphanumerics to
single hyphens, empty parts dropped. Example: `2018-honda-civic-lx-a1234`.
Rebuild it on save while the car is a draft. Once the car has been published,
never change it.

### 9.3 Price display (`PriceBlock`)

- `sold`: show "Sold". No price.
- `call_for_price` or no price: a "Call for price" button that dials the dealer.
- Special price set: show the special price, the regular price struck through,
  and "Save $X".
- Format with `Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 })`.
- Under the price: the dealer's `price_disclaimer`.
- If `features.calculator` is on: "Est. $X bi-weekly" from section 15, using the
  dealer's default rate and term and $0 down, linked to the calculator.
- Odometer format: `123,456 km`.

## 10. Inventory filters and sort

Used by `/inventory`, `/sold` and `/coming-soon` (same components, different status).

| Param                           | Meaning                                                                                                |
| ------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `make`                          | One or more makes, comma-separated                                                                     |
| `model`                         | One or more models, comma-separated (offered for every picked make; a model narrows its own make only) |
| `body`                          | One or more body types                                                                                 |
| `yearMin`, `yearMax`            | Year range                                                                                             |
| `priceMin`, `priceMax`          | Dollars, compared with `effective_price_cents`                                                         |
| `kmMax`                         | Odometer ceiling                                                                                       |
| `transmission`, `fuel`, `color` | One or more values each                                                                                |
| `sort`                          | `newest` (default), `price_asc`, `price_desc`, `year_desc`, `km_asc`                                   |
| `page`                          | 1-based, 24 cars per page                                                                              |

Rules:

- Parse with one Zod schema. Ignore unknown or invalid params instead of failing.
- Filter choices and counts come from that dealer's cars with that page's status.
- Cars with no price are left out when a price filter is set and sort last in
  price sorts. A `call_for_price` car counts as having no price.
- `newest` sorts by `published_at` desc; on `/sold` the default is `sold_at` desc.
- Changing a filter resets `page` to 1. The result count is always shown.
- No results: show a friendly message and a "Clear filters" link.
- Dealers have tens to a few hundred cars. Keep the queries simple.

## 11. VIN decode

A server action for logged-in staff. It calls
`https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/{vin}?format=json`
with an 8-second timeout. The service is free and needs no key.

Map by case-insensitive substring. Leave a field empty when nothing matches;
staff can always edit.

| vPIC field                                                     | Our field        | Notes                                                                                                  |
| -------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------ |
| `ModelYear`                                                    | `year`           |                                                                                                        |
| `Make`                                                         | `make`           | Convert from upper case to display case                                                                |
| `Model`                                                        | `model`          |                                                                                                        |
| `Trim`, else `Series`                                          | `trim`           |                                                                                                        |
| `BodyClass`                                                    | `body_type`      | sedan, coupe, hatchback, wagon, convertible, "sport utility" to `suv`, minivan, van, pickup to `truck` |
| `DriveType`                                                    | `drivetrain`     | FWD, RWD, AWD, 4WD/4x4                                                                                 |
| `FuelTypePrimary`, `FuelTypeSecondary`, `ElectrificationLevel` | `fuel_type`      | Detect hybrid and plug-in hybrid before gasoline                                                       |
| `TransmissionStyle`                                            | `transmission`   | Often empty                                                                                            |
| `EngineCylinders`                                              | `cylinders`      |                                                                                                        |
| `DisplacementL`, `EngineConfiguration`                         | `engine`         | Example: `2.0L I4`                                                                                     |
| `Doors`, `Seats`                                               | `doors`, `seats` |                                                                                                        |

If the service fails or returns an error code, show "Could not read this VIN.
Enter the details by hand." and keep the form usable. Record one real response
as a test fixture; do not call the live service in tests.

## 12. Dealer settings and theming

JSON shapes stored on `dealers` (validate with Zod on read and write, with defaults):

```ts
type Theme = {
  brand: string; // hex, for example "#D9480F"
  brandForeground?: string; // text on brand; computed for contrast when missing
  radius?: "none" | "sm" | "md" | "lg";
  font?: "sans" | "serif" | "rounded";
  style?: "light" | "dark"; // set from the background colour when one is saved
  // the rest of the palette; a colour left out follows the style
  secondary?: string; // footer and supporting parts
  accent?: string; // small highlights
  background?: string; // behind every page; a dark one makes the site dark
  neutral?: string; // text; borders, cards and muted tones are mixed from it
  headingFont?: "match" | "sans" | "serif" | "rounded" | "display";
  heroLayout?: "split" | "centered" | "compact" | "full" | "halves" | "search";
  cardStyle?: "outline" | "shadow" | "flat"; // car card surface
  cardLayout?: "standard" | "overlay" | "compact" | "list";
  columns?: "2" | "3" | "4"; // cars per row on wide screens
  headerStyle?: "standard" | "centered" | "overlay"; // overlay: see-through over the hero media
  buttonShape?: "match" | "pill";
  buttonStyle?: "filled" | "outline";
  sectionStyle?: "bands" | "plain" | "slanted";
  spacing?: "normal" | "compact" | "airy";
  heroTint?: "dark" | "brand"; // the shade over the hero photo or video
  headingStyle?: "bar" | "plain" | "centered"; // section headings
  topBar?: "show" | "hide"; // the address and phone bar above the menu
  footerStyle?: "columns" | "centered" | "four" | "minimal";
  visitContent?: "all" | "map" | "mapAddress" | "details"; // the home page's "Visit us" section
  visitMapPlace?: "right" | "left" | "top" | "bottom"; // where its map sits
  visitMapSize?: "normal" | "wide" | "full"; // the map's width when it has its own row
  footerTone?: "secondary" | "primary" | "plain"; // the footer's colour
  footerHours?: "hide" | "show";
  footerSocials?: "text" | "buttons" | "hide";
  footerAddressBar?: "hide" | "show"; // the address strip: right above the map when the page shows one, else above the footer
  sectionBackground?: "theme" | "single" | "alternate"; // home sections below the hero: the theme's own, one colour, or two in turns
  sectionColourA?: string; // hex; the first (or only) section colour
  sectionColourB?: string; // hex; the second colour for "alternate"
  motion?: "off" | "subtle" | "lively"; // subtle: fade and slide in on scroll, lift on hover; lively: also a slow hero zoom and a moving featured strip
  footerBadges?: Array<{ path: string; name: string }>; // up to 6 uploaded badges; name is the alt text
  filterStyle?: "list" | "card" | "boxes" | "chips"; // the car filters on the inventory pages
  filterPlace?: "left" | "right" | "top";
  topBarContent?: "both" | "address" | "phone" | "none"; // what the top bar shows
  topBarAlign?: "spread" | "left" | "center" | "right"; // where its text sits
  topBarText?: string; // the dealer's own short message in the top bar
  cardRatio?: "4:3" | "16:9" | "1:1"; // car photo shape
  heroTintOpacity?: number; // 0 to 100: how solid the shade over the hero media is
  heroTextOpacity?: number; // 20 to 100: how solid the headline text over the hero is
  heroSearchOpacity?: number; // 0 to 100: how solid the box behind the hero search is
  // where the headline and the search box sit: "auto", one of nine spots over the
  // hero media ("top-left" ... "bottom-right"), or "below" it
  heroTextPosition?: string;
  heroSearchPosition?: string;
  heroPosition?: string; // "center", "top", "bottom-left" and so on: the part of the hero media kept in view
  // the home page slideshow: up to 6 saved entries in order, each a library photo
  // or video or one of the dealer's own uploads (never a link); unset: no slideshow
  heroSlides?: string[];
  heroSlideSeconds?: number; // seconds each photo stays; a video plays to its end
  historyBadge?: string; // storage path of the dealer's vehicle history badge; shown instead of the report button
  // the dealer's own highlights row (1 to 4); unset: a list that follows `features`
  highlights?: Array<{
    icon: string; // one of a fixed list
    title: string;
    text?: string;
    link:
      | "none"
      | "inventory"
      | "financing"
      | "tradeIn"
      | "testDrive"
      | "contact"
      | "about"
      | "reviews";
  }>;
};

type Hours = Array<{
  day: 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday
  open: string | null; // "10:00", null = closed
  close: string | null; // "18:00"
}>;

type Socials = Partial<
  Record<
    "instagram" | "facebook" | "tiktok" | "youtube" | "x" | "googleBusiness",
    string
  >
>;

type Features = {
  testDrive: boolean;
  tradeIn: boolean;
  calculator: boolean;
  financing: boolean;
  reviews: boolean;
  team: boolean;
  comingSoon: boolean;
  sold: boolean;
  about: boolean;
}; // all default to true

type HomeSections = Array<{
  key:
    | "hero"
    | "highlights"
    | "bodyStyles"
    | "featured"
    | "about"
    | "reviews"
    | "location"
    | "contact";
  enabled: boolean;
  background?: string; // hex; this section's own background, over the pattern (not the hero)
}>; // order in the array is the order on the page

Section backgrounds and motion: text, cards and borders on a section colour
are worked out from that colour (`lib/theme/sections.ts`), so text stays
readable. Motion uses CSS and one IntersectionObserver
(`components/site/MotionReveal.tsx`); only transform and opacity move. It
runs only on the public site, never in the admin or its preview, and not at
all for a visitor whose device asks for reduced motion.
```

Theming: `app/[dealer]/layout.tsx` sets CSS variables (`--brand`,
`--brand-foreground`, `--radius`) on a wrapper element from the dealer's theme.
Tailwind maps them to `bg-brand`, `text-brand-foreground` and so on. The admin
Branding tab warns when brand and foreground contrast is under 4.5:1.

Palette: `app/[dealer]/(site)/layout.tsx` sets the page colours from the theme
with `paletteVars` in `lib/theme/palette.ts` (public site only, never the admin).
The Branding tab reads the main colours of the dealer's logo in the browser,
suggests palettes built from them (each checked for contrast), shows a preview
of each and of the whole site, and lets the dealer change any of the five
colours. Ready-made themes (`lib/theme/looks.ts`) set a suggested palette plus
fonts, corners, top section layout and card style in one click. Nothing is
saved until the dealer presses Save.

Links: `financing_url`, `map_embed_url`, `hero_video_url`, `history_report_url`
and every `socials` value must be `https` URLs. Check them on save and again
before rendering, and skip a bad one. `map_embed_url` must be a Google Maps embed
URL. `hero_video_url` is a link to a video file hosted elsewhere, played muted
with the hero image as its poster. A dealer may upload up to 7 of their own
videos (MP4 or WebM, 20 MB each) to the public `dealer-videos` bucket; the one
they pick is saved here as a `/dealer-videos/...` reference to that file. One exception to
`https`: `hero_video_url` may be a `/library/videos/...` path from the platform's
own hero library (`lib/storage/library.ts`, files in `public/library`). The Home
page tab offers those videos and a set of ready-made hero photos; a chosen photo
is copied into the dealer's storage as the hero image.

The menu is built from `features`: no link for a feature that is off. "Apply for
financing" goes to `financing_url` when set and `features.financing` is on,
otherwise to `/contact`.

## 13. Components

All take data as props. None fetch. None contain dealer-specific text.

```ts
type DealerPublic = {
  id: string;
  slug: string;
  name: string;
  phone: string | null;
  email: string | null;
  addressLine: string | null;
  city: string | null;
  province: string | null;
  postalCode: string | null;
  mapEmbedUrl: string | null;
  timezone: string;
  logoUrl: string | null;
  faviconUrl: string | null;
  heroImageUrl: string | null;
  heroVideoUrl: string | null;
  heroHeadline: string | null;
  heroSubheadline: string | null;
  aboutBlurb: string | null;
  registrationNote: string | null;
  theme: Theme;
  hours: Hours;
  socials: Socials;
  features: Features;
  homeSections: HomeSections;
  financingUrl: string | null;
  taxRateBps: number;
  defaultInterestRateBps: number;
  defaultTermMonths: number;
  priceDisclaimer: string;
  primaryHostname: string;
};

type Photo = {
  id: string;
  fullUrl: string;
  thumbUrl: string;
  width: number;
  height: number;
  alt: string;
};

type VehicleCardData = {
  id: string;
  slug: string;
  status: "coming_soon" | "available" | "sold";
  year: number;
  make: string;
  model: string;
  trim: string | null;
  odometerKm: number | null;
  transmission: string | null;
  drivetrain: string | null;
  fuelType: string | null;
  priceCents: number | null;
  specialPriceCents: number | null;
  callForPrice: boolean;
  cover: Photo | null;
  photoCount: number;
};

type VehicleDetail = VehicleCardData & {
  stockNumber: string;
  vin: string | null;
  bodyType: string | null;
  exteriorColor: string | null;
  interiorColor: string | null;
  engine: string | null;
  cylinders: number | null;
  doors: number | null;
  seats: number | null;
  fuelCityL100km: number | null;
  fuelHwyL100km: number | null;
  description: string | null;
  features: string[];
  disclosures: string | null;
  historyReportUrl: string | null;
  photos: Photo[];
  soldAt: string | null;
};
```

| Component                   | Props                                                                        | Used on                                         |
| --------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------- |
| `VehicleCard`               | `vehicle: VehicleCardData`, `dealer: DealerPublic`                           | Inventory, Sold, Coming soon, featured, similar |
| `VehicleGallery`            | `photos: Photo[]`, `title: string`                                           | Car page                                        |
| `VehicleSpecs`              | `vehicle: VehicleDetail`                                                     | Car page                                        |
| `PriceBlock`                | `vehicle: VehicleCardData`, `dealer: DealerPublic`, `size: 'card' \| 'page'` | Card, car page                                  |
| `StatusBadge`               | `status`                                                                     | Card, car page, admin table                     |
| `FilterPanel`               | `facets`, `value`, `basePath`                                                | Inventory pages                                 |
| `SortSelect`                | `value`, `options`                                                           | Inventory pages                                 |
| `Pagination`                | `page`, `pageSize`, `total`                                                  | Inventory pages                                 |
| `PaymentCalculator`         | `defaults` (price, tax, rate, term)                                          | Calculator page, car page                       |
| `LeadForm`                  | `mode`, `dealer`, `vehicle?`, `vehicles?` (for the test-drive picker)        | Contact, test drive, trade-in, car page         |
| `HoursTable`, `MapEmbed`    | `dealer`                                                                     | Home, Contact, footer                           |
| `ReviewList`                | `reviews`                                                                    | Home, Reviews                                   |
| `TeamGrid`                  | `members`                                                                    | Our Team                                        |
| `SiteHeader`, `SiteFooter`  | `dealer`                                                                     | Every public page                               |
| `VehicleForm`               | `vehicle?` (empty for new), `action`                                         | Admin add and edit                              |
| `PhotoUploader`             | `vehicleId`, `dealerId`, `photos`                                            | Admin edit                                      |
| `VehicleTable`, `LeadTable` | rows, filters                                                                | Admin lists                                     |

Car card: cover photo, status badge, title (`year make model trim`), three or four
key specs (km, transmission, drivetrain, fuel), `PriceBlock`, and buttons
View details, Book a test drive, Apply for financing (each only if its feature is on).

Car page for a sold car: SOLD badge, no price, no car-specific forms; show
similar available cars and a general contact button instead.

## 14. Leads and forms

One `LeadForm` component, four modes. One server action `submitLead`.

Fields for every mode: `name` (2 to 100 chars), `email`, `phone` (at least one of
the two), `message` (up to 2000 chars), `consent` (must be true), and a hidden
honeypot field `company` (must be empty).

| Mode         | Lead type         | Extra fields                                                                                                                              | Saved in `details`               |
| ------------ | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Contact      | `contact`         | `message` is required                                                                                                                     | nothing                          |
| Car question | `vehicle_inquiry` | `vehicleId` required                                                                                                                      | nothing                          |
| Test drive   | `test_drive`      | `vehicleId` optional (picker of available cars), `preferredDate` (today to +60 days), `preferredTime` (`morning`, `afternoon`, `evening`) | `preferredDate`, `preferredTime` |
| Trade-in     | `trade_in`        | `year`, `make`, `model`, `trim?`, `odometerKm`, `condition` (`excellent`, `good`, `fair`, `poor`), `vin?`, `notes?`                       | all of them                      |

What `submitLead` does:

1. Get the dealer from the route. Validate with the Zod schema for the mode.
2. If the honeypot is filled, return success and save nothing.
3. Rate limit: at most 5 leads per `ip_hash` per dealer in 10 minutes
   (`ip_hash` = SHA-256 of IP + `IP_HASH_SALT`; the IP is the first entry of the
   `x-forwarded-for` header). Over the limit: "Please try again later."
4. If `vehicleId` is given, check the car belongs to this dealer and is not a draft.
5. Insert the lead with `serviceClient()`.
6. Email the dealer through Resend: to `dealer_private.lead_emails` (fall back
   to `dealers.email`), from `RESEND_FROM_EMAIL` with the name
   "{dealer name} website", reply-to the shopper's email, subject
   "New {type} lead: {name}", body with every field and a link to the lead in admin.
7. If the shopper gave an email, send a short confirmation with reply-to the dealer.
8. If sending fails, the lead is still saved. Log to Sentry and store the error
   in `details.emailError`.

Consent line under every form, with a link to `/privacy`:
"I agree that {dealer name} may contact me about this request."

Trade-in photo upload is not in v1.

Admin leads: list newest first, filter by type and status, a badge with the count
of `new` leads in the sidebar. A lead page shows all fields, the car (if any),
tap-to-call and tap-to-email, and buttons Mark contacted, Close, Delete.

## 15. Payment calculator

One pure function in `lib/finance`. All money in cents, rates in basis points.

Inputs: `priceCents`, `tradeInCents`, `loanOwedCents`, `downPaymentCents`,
`termMonths`, `taxRateBps`, `annualRateBps`.

```
taxable   = max(0, price - tradeIn)
financed  = max(0, round(taxable * (1 + taxRate)) + loanOwed - downPayment)

for each frequency f: monthly = 12, biweekly = 26, weekly = 52
  n = round(termMonths * f / 12)
  r = annualRate / f
  payment = 0                          if financed = 0
          = financed / n               if r = 0
          = financed * r / (1 - (1 + r)^(-n))   otherwise
  round each payment to the nearest cent
```

Required test cases (tax 13% in all):

| Price   | Trade-in | Loan owed | Down   | Term | Rate  | Financed   | Monthly | Bi-weekly | Weekly |
| ------- | -------- | --------- | ------ | ---- | ----- | ---------- | ------- | --------- | ------ |
| $20,000 | $5,000   | $2,000    | $1,000 | 60   | 7.99% | $17,950.00 | $363.88 | $167.70   | $83.80 |
| $15,000 | $0       | $0        | $0     | 48   | 0%    | $16,950.00 | $353.13 | $162.98   | $81.49 |
| $10,000 | $12,000  | $0        | $0     | 60   | 7.99% | $0.00      | $0.00   | $0.00     | $0.00  |
| $9,995  | $0       | $0        | $1,500 | 36   | 9.49% | $9,794.35  | $313.70 | $144.52   | $72.20 |

The component starts from the dealer's `tax_rate_bps`, `default_interest_rate_bps`
and `default_term_months`, and from the car's price on a car page. It always shows:
"Estimate only. Not an offer of credit. Ask us for exact terms."

Admin calculator: a "Payment calculator" button in the admin menu opens a
popup for staff. It adds Additional fees and a second tax to the inputs above,
and every input has a slider and a number box. It uses the same function:
price = vehicle price + fees, tax rate = tax 1 + tax 2. It starts from the
dealer's tax, rate and term, with no price. It is for staff only and never
shown on the public site, so the fee field does not break §17.

## 16. SEO

- Titles (via `generateMetadata`):
  - Home: `{dealer name} | Used Cars in {city}, {province}`
  - Inventory: `Used Cars for Sale in {city} | {dealer name}`
  - Car: `{year} {make} {model} {trim} for sale in {city} | {dealer name}` (prefix `Sold: ` when sold)
- Canonical URLs always use the dealer's primary hostname. A filtered inventory
  URL is its own canonical only when its params are just `make` and/or `body`;
  otherwise the canonical is the unfiltered page.
- JSON-LD: `AutoDealer` on home and contact (name, address, phone, hours);
  `Car` with an `Offer` on each car page (price in CAD, availability from status).
- Open Graph image for a car is its cover photo.
- `sitemap.xml` per dealer: public pages that are on, plus every non-draft car.
  `robots.txt` allows all, disallows `/admin`, and points to the sitemap.
- `/admin` and `/platform` pages are `noindex`.
- Target: Lighthouse mobile performance 90 or higher on home, inventory and a car page.

View counts: a small client component on the car page calls
`increment_vehicle_view` once per page view after 3 seconds, skipping obvious
bots by user agent. It calls the function straight from the browser through a
helper in `lib/db`, not a server action, to save hosting credits. This is the
only component that talks to the database. The admin inventory table shows views
for the last 30 days.

## 17. Ontario price ads and privacy

- Ontario's regulator (OMVIC) requires an advertised price to include every fee
  the dealer will charge; only HST and licensing may be added. So: one price
  field, no fee fields, and the dealer's `price_disclaimer` under every price.
- `disclosures` on each car is free text shown near the price on the car page.
- `registration_note` is shown in the footer.
- Every form has the consent line and stores `consent`.
- Privacy and Terms pages start from a clearly marked template that the dealer
  must review. Do not present the template as legal advice.
- Sample reviews exist only in seed data. A live dealer's reviews are entered by
  the dealer and must be real.

## 18. Environment variables

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=                 # server only
RESEND_API_KEY=                      # server only
RESEND_FROM_EMAIL=                   # for example leads@mail.example.ca
PLATFORM_HOST=                       # hostname without port: app.example.ca, or platform.localhost locally
DEFAULT_DEALER_SLUG=                 # local and preview deploys only, never production
IP_HASH_SALT=                        # server only, any long random string
NEXT_PUBLIC_SENTRY_DSN=
SEED_PASSWORD=                       # local only, password for seed users
```

Keep a `.env.example` with the names and no values.

## 19. Seed data

`supabase/seed.ts` runs after the migrations in `pnpm db:reset`. It stops with an
error unless the Supabase URL is local (`127.0.0.1` or `localhost`). It creates:

- Two dealers with different brand colours: `north-star-auto` on
  `dealer1.localhost` and `lakeside-motors` on `dealer2.localhost`. Both are invented.
  Hostnames are stored without a port.
- One owner user per dealer (`owner@dealer1.test`, `owner@dealer2.test`) and one
  platform admin (`admin@platform.test`), all with `SEED_PASSWORD`.
- About 10 cars per dealer: mostly `available`, plus two `coming_soon`, one
  `sold` and one `draft`; a mix of makes, body types and prices; one with a
  special price and one with call for price. Leave `vin` empty.
- Three to five generated placeholder photos per car (plain colour with the car
  title drawn on it). Do not download photos.
- Three sample reviews, two team members, the three pages, and two leads per dealer.

## 20. Design direction

**[HUMAN]** Talal: put one or two screenshots of the look you want in
`docs/design/` and write two lines here about the style. Until then, use this default:

- Photo-first, plenty of white space, one brand colour used sparingly for
  buttons and links.
- Large clear type, big tap targets, sticky Call and Message buttons on car
  pages on phones.
- No stock photos, no pop-ups. Nothing on the public site moves by itself
  unless the dealer turns on Motion (Settings, Branding), and never for a
  visitor whose device asks for reduced motion.

### 20.1 Admin look

The admin is fast and easy to scan: tables, forms and clear buttons, with icons
and one fixed admin palette. It never uses the dealer's brand colour.

- **Icons:** `lucide-react`. Every sidebar item, page title, main button and
  empty state has an icon.
- **Section colours:** each sidebar section has its own colour, used for its
  icon, its active menu item and its page title: Inventory blue, Customers
  teal, Leads amber, Analytics purple, Settings gray. Content, Team and My
  profile use gray. The colours live in one file, `lib/admin/colours.ts`.
- **Status colours:** Draft gray, Coming soon amber, Available green, Sold red.
  The same colours in tables, filters and charts. A status always shows its
  label and its icon, never colour alone.
- **Cards:** number cards have a soft colour background and a matching icon.
- **Light and dark mode:** a switch in the admin header (the sidebar on a
  computer, the top bar on a phone). The choice is kept in a cookie on that
  device; light is the default. The public site, the Branding preview and the
  printed contract are not affected.
- **Contrast:** text and icons meet 4.5:1 on their background in both modes.

## 21. Out of scope for v1

Do not build these. They are Phase 9.

- CSV import, inventory export, marketplace feeds (the analytics tables do have
  a CSV download, §25)
- Price history and price-drop badges
- More languages, right-to-left layout
- Different permissions for owner and staff, activity log
- SMS alerts, shopper accounts, saved searches
- Billing for dealers
- Window stickers and QR codes
- Trade-in photo upload
- Online credit applications (v1 links out to the dealer's own financing page)

## 22. Changes from the PDF plan

- Three more tables than the PDF listed: `platform_admins`, `dealer_private`
  (keeps lead emails out of public reach) and `vehicle_views` (Phase 6).
- Pages live under an internal `app/[dealer]/` folder. Public URLs are unchanged.
- Password reset uses an emailed code instead of a link.
- Photos fall back to JPEG in browsers that cannot make WebP.
- Trade-in photo upload moved to Phase 9.
- Hosting is Netlify on the free plan instead of Vercel, and Supabase stays on
  its free plan, to run the first dealer at $0 a month (section 23).
- Subtask 7.4 is now a free-plan check. Subtasks 0.8 (host check), 0.9 (CI),
  7.12 (keep-alive) and 7.13 (weekly backup) are new.
- Phase 8 waits until a second dealer signs.

## 23. Running on free plans (for now)

The first goal is to test with one dealer at $0 a month. Paid plans come later,
when there are paying dealers. The limits below were checked on 30 November 2026.
Check them again before go-live.

| Service                            | Plan | Limits that matter                                                                                                                                                                                                                                                          |
| ---------------------------------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Netlify (hosting)                  | Free | 300 credits a month, hard limit. Production deploy: 15 credits. Bandwidth: 20 credits per GB. Web requests: 2 credits per 10,000. Compute: 10 credits per GB-hour. Deploy Previews and branch deploys: free. When credits run out, the site is paused until the next month. |
| Supabase (database, login, photos) | Free | 500 MB database, 1 GB of files, 5 GB egress plus 5 GB cached egress a month, 2 active projects, no automatic backups, paused after 7 days of low activity.                                                                                                                  |
| Resend (email)                     | Free | 3,000 emails a month, 100 a day, one sending domain.                                                                                                                                                                                                                        |
| NHTSA vPIC (VIN decode)            | Free | No key.                                                                                                                                                                                                                                                                     |

### 23.1 What this means for the build

- **Deploys.** Do not publish every commit to production. Use Deploy Previews and
  branch deploys to check that the build passes. Make a production deploy only
  when Talal asks.
- **Builds need no database.** No page reads the database at build time. Data is
  read at request time and cached (section 8).
- **One cloud database.** Develop against local Supabase. In Phase 7, create a
  single Supabase Free project for the test and, later, the live site. Preview
  deploys use that same project, so run migrations on it deliberately and never
  run the seed script against it.
- **Test address first.** The test runs on the site's free Netlify address. Put
  that hostname in `dealer_domains` as the primary. The dealer's real domain and
  current site stay untouched until he approves. Then add the real hostnames,
  make one primary, and change DNS.
- **No indexing on the test address.** While the dealer's primary hostname ends
  in `.netlify.app`, every page sends `noindex` and `robots.txt` disallows all,
  so Google does not list a copy of the dealer's site. The same applies to any
  request whose host is not the dealer's primary hostname, such as a preview deploy.
- **Photos.** Keep them small and cacheable (section 6). 1 GB holds roughly 100
  cars with 30 photos each. Photo downloads are the first limit a busy live site
  will reach.
- **Keep-alive.** A scheduled GitHub Actions workflow, once a day, reads one row
  through the Supabase REST API and requests the dealer's home page. It fails if
  either does not answer, which makes GitHub email Talal.
- **Backups.** A scheduled GitHub Actions workflow, once a week, dumps the
  database (schema and data) and keeps the file as a workflow artifact. The repo
  must stay private, because the dump holds leads. Photos are not backed up;
  staff keep the originals.
- **No paid add-ons.** No image resizing service, no paid analytics, no paid
  monitoring.

### 23.2 When to move up

| Sign                                            | Move                                                                                                                                                                       |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Netlify credits above 70% before the month ends | Netlify Personal: $9 a month, 1,000 credits                                                                                                                                |
| Photo files near 1 GB, or egress near its limit | Supabase Pro: $25 a month (100 GB of files, 250 GB egress, daily backups, no pausing). Or move photos to Cloudflare R2 (10 GB free, no download fees) behind `lib/storage` |
| A second dealer signs                           | Start Phase 8 and review both plans                                                                                                                                        |

Rough estimate, to check against real numbers in the first month: about 3,000
visits a month uses around 140 Netlify credits, which leaves room for about ten
production deploys.

## 24. Customers and sales contract

Staff keep a list of customers and make the **used vehicle sales contract** for a
sale. The dealer calls it the bill of sale. It is admin only: nothing in this
section is public.

**The sample.** `docs/design/sales-contract-sample.pdf` is a real contract. It
holds a real person's details, so it is git-ignored and never committed. Never
copy a name, address, phone, licence number or VIN from it into code, tests,
seed data or docs. Follow what is **visible** on its two pages. Its hidden text
layer also holds an older variant (BUYER'S, AMVIC FEE): ignore that variant.

### 24.1 Routes

| Route                             | What it does                                                            |
| --------------------------------- | ----------------------------------------------------------------------- |
| `/admin/customers`                | List, newest first. Search by name, phone, email or licence number      |
| `/admin/customers/new`            | Photo of the back of the licence, then the form to check and save       |
| `/admin/customers/[id]`           | Details and edit, the licence photo, this customer's sales, "New sale"  |
| `/admin/customers/[id]/sales/new` | Pick one of this dealer's cars, then the sale form                      |
| `/admin/sales`                    | Every sale, newest first, with its status                               |
| `/admin/sales/[id]`               | The sale form while it is a draft; a read-only summary once it is final |
| `/admin/sales/[id]/contract`      | The print-ready contract, two Letter pages, "Print / Save as PDF"       |
| `/admin/account`                  | Renamed "My profile": full name, registration number, change password   |
| `/admin/settings?tab=contract`    | The contract's fixed paragraphs for this dealer                         |

"Customers" is a new item in the admin sidebar. Every page and action calls
`requireDealerMember` (rule 4).

### 24.2 Data

```sql
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (id) on delete cascade,
  first_name text not null,
  middle_name text,
  last_name text not null,
  address_line text,
  city text,
  province text,          -- full name, for example "Ontario"
  postal_code text,
  phone text,
  email text,
  licence_number text,
  licence_expiry date,
  licence_photo_path text, -- in the private bucket, never a public URL
  deleted_at timestamptz,  -- soft delete (24.4)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create type public.sale_status as enum ('draft', 'final');

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete restrict,
  vehicle_id uuid references public.vehicles (id) on delete set null,
  status public.sale_status not null default 'draft',
  sale_date date not null,
  details jsonb not null default '{}', -- every value staff typed (24.5)
  snapshot jsonb,                      -- written once, at Finalize (24.7)
  finalized_at timestamptz,
  finalized_by uuid references auth.users (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

- Only the fields above are kept for a customer. Nothing else from the barcode
  is stored, logged or sent anywhere: no date of birth, no sex, no height, and
  not the raw barcode text.
- `details` holds the typed values of the sale form as one JSON object. Its
  shape is the sale form's Zod schema, checked on every save. Money inside it is
  integer cents, distance is integer kilometres (rule 10).
- A database trigger refuses any change to a row whose `status` is `final`.
- Row Level Security on both tables: members of the dealer only, for read,
  insert and update. Members may delete a **draft** sale. A final sale is never
  deleted from the app, and a customer row is never deleted, only marked
  (24.4). Anonymous users get nothing.
- Deleting a car does not delete its sales: `vehicle_id` becomes empty. A final
  contract still prints from its snapshot. A draft asks for a car again.
- New columns:
  - `dealers`: `fax text`, `tax_id text`, `dealer_registration_number text`,
    `contract_text jsonb` (24.9; empty means the defaults).
  - `dealer_users`: `full_name text`, `registration_number text`. A user may
    update these two columns on their own row and nothing else (a column grant
    plus a policy on `user_id = auth.uid()`).
- Storage: a new **private** bucket `customer-documents`, images only, 5 MB a
  file. Path `{dealer_id}/{customer_id}/licence-{time}.{ext}`. Members of the
  dealer only, for read, upload and delete. A photo is shown through a signed
  URL that lasts a few minutes. It is never public, and nothing that holds it is
  cached. All of it goes through `lib/storage`.
- One new migration file. It must be pushed to the cloud database by Talal.

### 24.3 Reading the licence

1. On `/admin/customers/new` staff uploads, or takes, a photo of the **back** of
   the driver's licence. Two buttons: "Take a photo" opens the camera on a
   phone (`capture="environment"`); "Choose a photo" offers the photos and
   files already on the device.
2. The browser decodes the PDF417 barcode with the free `zxing-wasm` library,
   from the **original full-size photo**, before any resizing. No photo or
   barcode text leaves the browser for an outside service. The library's `.wasm`
   file is served from our own site, not from a CDN. It is loaded only on this
   page.
3. `lib/licence` parses the AAMVA text. It is a pure function with unit tests.

| Field                 | AAMVA element(s)                                                  |
| --------------------- | ----------------------------------------------------------------- |
| Last name             | `DCS`; else the first part of `DAA`                               |
| First and middle name | `DAC` and `DAD`; else `DCT` (given names); else the rest of `DAA` |
| Street                | `DAG`                                                             |
| City                  | `DAI`                                                             |
| Province              | `DAJ`, turned into its full name ("ON" becomes "Ontario")         |
| Postal code           | `DAK`, trimmed; a Canadian code is shown as "A1A 1A1"             |
| Licence number        | `DAQ`                                                             |
| Licence expiry        | `DBA`, as `CCYYMMDD` or `MMDDCCYY`, whichever makes a real date   |

All thirteen provinces and territories are named. A code that is not one of
them is kept as it is. 4. If the barcode cannot be read, or a needed field is missing (first name, last
name, licence number, expiry, street, city, province or postal code), show
exactly: "We could not read this licence. Please upload a clearer photo of
the back of the card." Staff can replace the photo or type the details.
Whatever was read is still filled in. 5. The fields always show in a form to check and fix before saving. Staff adds
phone and email there. An expired licence shows a warning and does not block. 6. The photo is resized in the browser (longest side 2000 px) and stored in the
private bucket once the customer is saved. Replacing it deletes the old file.

### 24.4 Customers

- The list shows name, phone, city and the date added, with a search box.
- The customer page shows the details, the licence photo (signed URL), the
  customer's sales with their status, and a "New sale" button.
- Deleting a customer is a **soft delete**: the row gets a `deleted_at` time and
  leaves the list and the search. Their licence photo and their draft sales are
  deleted for good. Their **final contracts are kept** and still open from
  `/admin/sales`, because a dealer must be able to show the record of a sale.
  If they have final contracts, a second confirm says so.
- `/admin/sales` lists every sale of the dealer, newest first, with its status,
  including sales of customers who were deleted.

### 24.5 The sale form

"New sale" starts on a customer's page. Staff picks one of this dealer's cars;
a car without a VIN cannot be picked. The form has the sections of page 1 of the
sample, in the same order. What the app knows is filled in; staff types the rest.

| Section                    | Fields                                                                                                                                                    | Starts as                                                                                         |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Header                     | Dealer logo, legal name, address, phone, fax, tax ID, dealer registration number; date                                                                    | Read-only from the dealer's profile. Date is the sale date, today                                 |
| Purchaser                  | Full name, address, city, province, postal code, phone, fax, email, licence number, licence expiry                                                        | From the customer. Fax is typed per sale and not kept on the customer                             |
| Insurance                  | Company, policy number, expiry, agent, agent phone                                                                                                        | Empty; typed per sale                                                                             |
| Description of vehicle     | Year, make, model, trim, colour, stock number, VIN                                                                                                        | From the car                                                                                      |
| Distance travelled         | Reading, miles or kilometres, the three odometer statements (checkboxes), delivery date                                                                   | The car's odometer, "Kms" ticked, statements off                                                  |
| Description of traded-in   | Year, make, model, trim, colour, VIN, distance with miles or kilometres, owing to, estimated amount of lien                                               | Empty; all optional                                                                               |
| Warranty                   | Company, period, extended warranty description, dealer warranty description                                                                               | Empty; all optional                                                                               |
| Financing                  | Monthly payments, interest rate, payment start date, total payment, payments term, lending institution; "will the dealer receive an incentive": yes or no | Empty; incentive "no"                                                                             |
| Comments                   | Free text                                                                                                                                                 | The car's disclosures text                                                                        |
| Sales person and manager   | Name and registration number for each                                                                                                                     | Sales person: the signed-in user. Manager: picked from the dealer's users. Both can be typed over |
| Purchase price calculation | 24.6                                                                                                                                                      | Selling price: the car's price                                                                    |
| Vehicle sold "as is"       | Yes or no                                                                                                                                                 | No                                                                                                |

One Zod schema for the whole form, used in the browser and again on the server
(rule 8). A sale is saved as a draft and can be reopened and changed.

### 24.6 Money rules

One pure function in `lib/finance` works out every line. All amounts are integer
cents. The form shows the results live. Tax is rounded half up to the cent; an amount of zero or less has no tax.

| Line                      | Rule                                                                          |
| ------------------------- | ----------------------------------------------------------------------------- |
| Selling price             | Typed. Starts at the car's price                                              |
| Extended warranty         | Typed                                                                         |
| Extra lines               | Up to 6, each a label and an amount: the sample's six blank rows              |
| **Sub-total** (1)         | Selling price + extended warranty + extra lines                               |
| Less: trade-in allowance  | Typed                                                                         |
| Net difference            | Sub-total 1 − trade-in allowance                                              |
| Tax on net difference     | Net difference × the dealer's tax rate (`tax_rate_bps`)                       |
| Licence fee               | Typed                                                                         |
| Gasoline                  | Typed                                                                         |
| Payout lien on trade-in   | Typed                                                                         |
| **Sub-total** (2)         | Net difference + tax + licence fee + gasoline + payout lien on trade-in       |
| Deposit                   | Typed                                                                         |
| Insurance                 | Typed                                                                         |
| Tax on insurance          | Insurance × the dealer's tax rate (13% for the first dealer), rounded half up |
| Lien registration fee     | Typed                                                                         |
| Net amount to be financed | Typed by staff. Starts empty; empty prints a blank line                       |
| Cost of borrowing %       | Typed by staff. Starts empty; empty prints a blank line                       |
| **Total balance due**     | Sub-total 2 − deposit + insurance + tax on insurance + lien registration fee  |

Test case: selling price 6,000.00 and nothing else, at 13% tax, gives tax
780.00, sub-total 6,780.00 and total balance due 6,780.00.

Rule 11 (one all-in price) is about the advertised price on the public site.
These contract lines are a different thing and are allowed.

### 24.7 Draft and final

- A sale is a draft until staff clicks **Finalize**.
- Finalize writes `snapshot`: the dealer's header values, the purchaser's
  values, the car's values, every typed value, every calculated amount, and all
  the contract text as it was at that moment. It also sets `status` to `final`.
- Finalize offers "Mark this car as sold", on by default. It uses the existing
  status rule (§9.1) and refreshes the public site (§8).
- A final contract always renders from its snapshot and can no longer be
  edited. Later changes to the customer, the car, the dealer's profile or the
  contract text do not change it.

### 24.8 The printed contract

A print-ready page for US Letter paper, two pages, with a "Print / Save as PDF"
button that opens the browser's print dialog. No PDF library. A draft prints
with a "DRAFT" mark.

**Page 1** matches the sample: the same sections, in the same order, with the
same labels, in the same two columns and boxes.

- Top: logo and the dealer's name, address, phone and tax ID on the left; the
  title "USED VEHICLE SALES CONTRACT" on the right; under it "Dealer #", "HST #"
  and "Date".
- The purchaser box, across the full width.
- Left column: Description of vehicle, Distance travelled and delivery date,
  Description of traded-in, Warranty, Financing (with the disclosure question
  and a "Purchaser's Initials" line), Comments, then sales person and manager
  names, registration numbers and signature boxes.
- Right column: Purchase price calculation, the consent paragraph, Vehicle sold
  "as is" with yes and no, the "as is" paragraph and its initials line, the
  "SALES FINAL" paragraph, then the lines for the purchaser's signature, the
  co-signer's name and the co-signer's signature.

**Page 2** is fixed text, copied from the sample: Important information
respecting motor vehicle sales, the additional rights line, Safety standards
certificate, Terms and conditions 1 to 4, and the two Canadian Motor Vehicle
Arbitration Plan paragraphs. Where the sample shows another organization's logo,
only its text is printed.

**Left blank for a pen:** every signature, every initials line, and the
co-signer's name and signature.

**Format:** money prints as `6,000.00`, dates as `MM/DD/YYYY`, like the sample.

**Spelling.** The sample's mistakes are fixed; no meaning changes:

| In the sample                | Printed as                                |
| ---------------------------- | ----------------------------------------- |
| UKNOWN                       | UNKNOWN                                   |
| SUBSTANTIALY                 | SUBSTANTIALLY                             |
| ODEMETER                     | ODOMETER                                  |
| RECEVIE                      | RECEIVE                                   |
| MAINTED                      | MAINTAINED                                |
| GURANTEED                    | GUARANTEED                                |
| TRANPORTATION                | TRANSPORTATION                            |
| WIYH                         | WITH                                      |
| THE PURCHASER HEREBY CONSENT | THE PURCHASER HEREBY CONSENTS             |
| COLOR (trade-in box)         | COLOUR, as in the vehicle box             |
| DRIVER'S LICENSE NO.         | DRIVER'S LICENCE NO., as in "LICENCE FEE" |

### 24.9 Contract text per dealer

The fixed paragraphs of page 1 (the consent paragraph, the "as is" paragraph,
the "SALES FINAL" paragraph and the financing disclosure question) and all of
page 2 are stored per dealer in `dealers.contract_text` and edited on a
"Contract" tab in Settings. The defaults are the sample's wording with the
spelling fixed. Labels and boxes are not editable. A "Back to the default"
button restores one block.

This wording is the dealer's legal responsibility. The tab says so.

### 24.10 Dealer and user profile

- The contract header comes from the dealer's profile: logo, legal name,
  address, phone, fax, tax ID / HST number and dealer registration number. The
  three new fields are added to Settings, Profile. No dealer detail lives in
  code (rule 1).
- Each staff user has a full name and a registration number, edited on "My
  profile". The sales person defaults to the signed-in user. The manager is
  picked from the dealer's users. Both can be typed over on the sale.

### 24.11 Security and privacy

- Customers, sales and licence photos are for members of the dealer only. Both
  tables and the bucket are added to the leak tests (§5.3).
- Customer details and licence numbers never go to logs or to Sentry. Errors
  carry ids only.
- Pages that show a customer, a sale or a licence photo are never cached.
- Every existing rule applies: a guard on every server action, one Zod schema
  per form, queries only in `lib/db`, storage only through `lib/storage`, free
  plans only. No paid OCR or AI service.
- All members of a dealer can see its customers and contracts. Different
  permissions for owner and staff stay out of scope (§21).

### 24.12 Tests

- Unit: the AAMVA parser with a made-up barcode string, both date formats, and
  each way a name can be given; the money function with the test case in 24.6.
- Leak tests: another dealer's user and an anonymous user can read, change and
  delete nothing in `customers`, `sales` or `customer-documents`.
- Browser: add a customer by typing, make a sale, see the live totals, finalize,
  and open the contract.

### 24.13 Not now

Reading the front of the card, e-signatures, emailing the contract, lender or
insurance integrations.

### 24.14 Decided with Talal (2026-12-01)

1. Total balance due = sub-total 2 − deposit + insurance + tax on insurance +
   lien registration fee.
2. Tax on insurance is calculated: insurance × the dealer's tax rate (13%).
3. Net amount to be financed and cost of borrowing % are two boxes that start
   empty. Staff decides what to type; an empty box prints a blank line (Talal,
   2026-12-01).
4. Six extra lines, all usable, as in the sample.
5. Three odometer checkboxes in the form. On paper the third prints as YES when
   ticked and NO when not.
6. "Tax Id" and "HST #" are one number, `tax_id`, printed in both places.
7. Deleting a customer is a **soft delete**: see 24.4.

## 25. Analytics

`/admin/analytics`, a new sidebar item (purple). Every page and query guards
with `requireDealerMember`. No paid or outside analytics service.

### 25.1 Data

Only our own tables: `vehicles`, `vehicle_views`, `leads` and `sales`. All
queries live in `lib/db/analytics.ts`, run as the signed-in user (so Row
Level Security keeps each dealer apart) and are never cached. The sums and
groupings are pure functions in `lib/analytics`, with unit tests.

| Number or chart                      | Rule                                                                                                                                                                                                     |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cars in stock                        | Cars for sale at the end of the period: listed by then (published, or added when never published), not sold by then, and not a draft now. Compared with the same count at the end of the previous period |
| Cars sold                            | Cars whose `sold_at` falls in the period                                                                                                                                                                 |
| Revenue                              | The selling prices of final contracts whose sale date falls in the period. Taxes, fees and extra lines are not counted                                                                                   |
| New leads                            | Leads created in the period                                                                                                                                                                              |
| Page views                           | The sum of `vehicle_views` in the period                                                                                                                                                                 |
| Change                               | Each number against the period of the same length just before it, as a percentage. Shown as "New" when the previous value was 0                                                                          |
| Cars sold and revenue per month      | Bar chart, the months of the period                                                                                                                                                                      |
| Leads per week by type               | Stacked bar chart, weeks starting on Monday                                                                                                                                                              |
| Most viewed cars                     | Top 10 by views in the period, with a link to the car in the admin                                                                                                                                       |
| Average days in stock before a sale  | For the cars sold in the period: `sold_at` minus `published_at` (or `created_at` when it was never published)                                                                                            |
| Inventory by status and by body type | Bar charts of the cars as they are now, in the status colours                                                                                                                                            |

### 25.2 Page

- Date range: last 7 days, last 30 days (the default), last 90 days, this year,
  or custom (from and to). The range is in the page address.
- A top row of number cards with the change against the previous period.
- Charts use shadcn/ui charts (Recharts). Each chart's numbers are also in a
  table, and each table has a "Download CSV" button. The CSV is made in the
  browser from the numbers on the page.
- A chart with no data shows "No data yet".
- Dates follow the dealer's time zone.

## 26. Customer reviews and Google reviews

Replaces the earlier Places API version (Phase 2D), which showed only 5 reviews
chosen by Google and was dropped. The dealer's Google reviews are imported once a
week into a new admin tab, **Customer reviews**. Staff choose which ones appear
on the public site. Until Google access is approved, staff add reviews by hand,
so the tab works from day one.

### 26.1 Source

- Only the official **Google Business Profile API**, with the dealer's own Google
  account: `GET https://mybusiness.googleapis.com/v4/accounts/{a}/locations/{l}/reviews`
  (`pageSize` 50, `pageToken`, `orderBy=updateTime desc`). It returns every review
  of a verified location, plus `averageRating` and `totalReviewCount`.
- The account and location come from the Account Management API
  (`accounts.list`) and the Business Information API (`accounts.locations.list`,
  `readMask=name,title,metadata`). `metadata.mapsUri` is the dealer's Google page.
- OAuth scope: `https://www.googleapis.com/auth/business.manage`.
- Never the Places API, never scraping Google Maps.

### 26.2 Google's rules we follow

- **Storage:** the Business Profile API policies say content may be stored "for
  no more than 30 calendar days". The weekly sync refreshes every Google review
  it receives. Any Google review not refreshed for 30 days (the dealer
  disconnected, or the sync kept failing) is **deleted** by the next run, which
  also runs when nothing is connected. Manual reviews are kept.
- **Attribution:** each Google review shows the label "Google" and a link to the
  dealer's Google page (`metadata.mapsUri`).
- **No changes:** review text is shown exactly as Google gives it. Never edited.
- Anonymous reviewers show as "A Google user" with no photo.

### 26.3 Data

`reviews` (existing table) gains:

| Column             | What                                                                  |
| ------------------ | --------------------------------------------------------------------- |
| `source`           | `'manual'` or `'google'`, not null, default `'manual'`                |
| `source_label`     | the old free-text `source` column, renamed (for example "Facebook")   |
| `external_id`      | Google's `reviewId`; unique per dealer; null for manual reviews       |
| `author_photo_url` | Google's `profilePhotoUrl`, https only                                |
| `reply_text`       | the dealer's reply on Google (shown in the admin only)                |
| `removed_at`       | set when a review is no longer returned by Google: hidden on the site |
| `featured_order`   | 1 to 6 when featured on the home page, else null                      |
| `last_synced_at`   | when the sync last saw this review                                    |

`review_date` (existing) holds Google's `createTime`. New Google reviews arrive
with `is_published = false`. Text edits are refused for Google reviews by a
trigger (only `is_published` and `featured_order` may change).

`dealer_private` gains `google_refresh_token` (encrypted, see 26.5),
`google_account`, `google_location`, `google_connected_by`,
`google_rating`, `google_review_count`, `google_synced_at`,
`google_sync_error`. The token column is **not granted to `authenticated`**: no
browser and no staff query can read it, not even its encrypted form.
`dealers` gains `google_maps_url` (public, for the attribution link).

Migrations also drop `dealers.google_place_id` (Phase 2D).

### 26.4 Import

- **Weekly:** a GitHub Actions workflow (free), Mondays 08:00 UTC, calls
  `POST /api/cron/google-reviews` on the site's address (the `SITE_URL`
  secret the keep-alive job already uses) with
  `Authorization: Bearer {CRON_SECRET}`. The route answers on every dealer's
  address and works on every connected dealer; it checks the secret first
  (constant-time, at least 32 characters), and with no secret set nothing gets
  in. It moves to the platform address when that exists (Phase 8).
- **Sync now** button in the tab: a server action for a member of that dealer;
  at most once every 10 minutes per dealer.
- Per dealer: read every page of reviews; insert new ones (unpublished), update
  changed ones (text, stars, photo, reply, `last_synced_at`), set `removed_at`
  on Google reviews no longer returned, clear it when one comes back; save the
  average and the count; then delete Google reviews not seen for 30 days.
- A run that fails for a dealer saves a short reason in `google_sync_error` and
  goes on with the next dealer. Tokens, review text and reviewer names never go
  to logs or Sentry.
- These two places use the secret key (CLAUDE.md rule 6 gains them): the cron
  route after it matched `CRON_SECRET`, and the Sync now action after
  `requireDealerMember`. Both touch only the one dealer they work on.

### 26.5 Connecting Google (Settings > Integrations)

- A new Settings tab **Integrations** with "Connect Google" and, when connected,
  the Google account's location name, the last sync and "Disconnect".
- `GET /admin/integrations/google/start` (member guard) redirects to Google's
  consent screen with `access_type=offline`, `prompt=consent` and a random
  `state` kept in a short-lived, http-only cookie.
- `GET /admin/integrations/google/callback` (member guard, state checked)
  swaps the code for tokens, lists the locations, and saves the refresh token.
  With more than one location, staff pick one.
- The refresh token is encrypted with AES-256-GCM using `GOOGLE_TOKEN_KEY`
  (32 random bytes, server only) before it is stored. "Disconnect" deletes it
  and asks Google to revoke it.
- New secrets, all **[HUMAN]**, server only: `GOOGLE_OAUTH_CLIENT_ID`,
  `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_TOKEN_KEY`, `CRON_SECRET` (also a
  GitHub Actions secret).

### 26.6 Admin tab (`/admin/reviews`, star icon, amber)

- At the top: Google's average rating and total count, the last sync, and Sync now.
- Filters: stars, published or not, source, date (newest or oldest first).
- Each row: stars, name (and photo), date, the full text, a "Google" or "Added
  by hand" label, the dealer's reply if any, and a **publish switch**.
  "Removed on Google" rows show that label and cannot be published.
- Bulk: tick rows, then "Publish" or "Unpublish".
- **Featured on the home page:** up to 6, ordered by drag (and up and down
  buttons for keyboards).
- "Add a review" for manual reviews: name, stars, text, date, label. Manual ones
  can be edited and deleted; Google ones cannot.
- The old Content > Reviews page moves here.

### 26.7 Public site

- Only published reviews that are not removed show.
- Home page: the featured reviews in their order; with none featured, the 3
  newest published.
- `/reviews`: every published review, newest first.
- A Google review shows its photo, name, stars, date, the text as written, the
  label "Google" and a link to the dealer's Google page.

## 27. The Classic theme

A ready-made look in Settings, Branding, modelled on nouhauto.ca (study in
`docs/design/classic-theme.md`). Like every preset it is only stored values:
any dealer can pick it, with their own colours, logo, photos and text. Nothing
from the old site's code, CSS, scripts or theme images is copied, and there is
no "Powered by" for its provider.

### 27.1 New theme options

Each is a `LAYOUT_OPTIONS` key with its default first, so other presets and
existing dealers do not change. The Classic preset turns them on.

| Key              | Values                                      | What it does                                                                                                                                                                  |
| ---------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `font`           | adds `titillium`                            | Titillium Web (free Google font, weights 300 to 700), loaded only when used                                                                                                   |
| `headerStyle`    | adds `classic`                              | a black band with the logo and three contact blocks (phone, email, address, each with a brand-colour label), then a menu bar with the last item as a slanted brand-colour tab |
| `menuStyle`      | `flat`, `grouped`                           | grouped puts pages under three dropdowns: Inventory (all, coming soon, sold), Financing (payment calculator, the dealer's financing link), Dealership (about, team, reviews)  |
| `floatingDock`   | `hide`, `show`, `bottomLeft`, `bottomRight` | small call, map and first social buttons: `show` at the middle of the left edge, or in a bottom corner 16 px from the edges; wide screens only                                |
| `headingTone`    | `plain`, `twoTone`                          | section headings in capitals, the last word in the brand colour                                                                                                               |
| `bodyStyleLook`  | `tiles`, `drawings`                         | the body-style section as line drawings of car shapes (our own SVGs)                                                                                                          |
| `featuredLayout` | `grid`, `carousel`                          | featured cars in a carousel with arrows and dots                                                                                                                              |
| `reviewsLayout`  | `grid`, `carousel`                          | home page reviews in a carousel                                                                                                                                               |
| `aboutStyle`     | `band`, `photoPanel`                        | the about section on a full-width photo (uploaded in Settings, Home page) with a see-through dark panel                                                                       |
| `inventoryView`  | `grid`, `list`                              | the starting view; a list/grid switch shows on the inventory page in both                                                                                                     |
| `filterStyle`    | adds `dropdowns`                            | filters as a row of dropdowns above the cars                                                                                                                                  |
| `carPageLayout`  | `standard`, `classic`                       | a photo grid (one large, four small), spec tiles with icons, collapsible feature lists and a white price box with outlined buttons                                            |

The hero search "below" the picture is the existing `heroSearchPosition:
"below"`; the Classic preset uses it with a dark band.

### 27.2 The list view

Each car is a wide row: photo with photo count on the left; the title, VIN and
stock number, a spec table (engine, transmission, drivetrain, colours,
odometer, fuel economy) in the middle; the price (special price with the old
one struck out) and the history report badge on the right; three buttons:
View details, Book a test drive, and the dealer's financing link if set.

### 27.3 Not built

Print window sticker and a financing application form (§21). A Google logo on
review cards (§26 keeps the "Google" label).

### 27.4 Nouh Auto

Nouh Auto switches to Classic in Settings, Branding (one click, no code). The
old site's look is matched with his own logo, photos and text stored in his
settings and content.

## 28. The About section

The About section on the home page is set up in Settings > Home page, in the "About section" box. Its text is the dealer's `about_blurb`. Everything else is stored in the "about" entry of `home_sections` (no new column), checked by `aboutSettingsSchema` in `lib/validation/about.ts`. The same schema checks the form in the browser and on the server.

| Setting                                   | Values                                                                    | Notes                                                                                                                                                                                |
| ----------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `title`                                   | text, up to 120                                                           | `**word**` shows that word in the accent colour. Empty: "About {name}", or "Welcome to {name}" on a background picture. Without marks, a two-tone theme still colours the last word. |
| `accentLine`                              | on, off                                                                   | the short bar above the title                                                                                                                                                        |
| `titleAlign`                              | `left`, `center`, `right`                                                 | beats the theme's centred headings                                                                                                                                                   |
| `buttonShow`, `buttonLabel`, `buttonHref` | on/off, up to 40, a page (`/about`) or an `https` link                    | empty label: "More about us" (or "Read more" on a picture); empty link: the About page, and no button when that page is off                                                          |
| `layout`                                  | `left`, `right`, `background`, `none`                                     | picture beside the text, behind it, or none. With no picture uploaded the section shows as `none`.                                                                                   |
| `photoWidth`, `corners`, `align`          | `30`/`40`/`50` %, `square`/`rounded`, `top`/`center`/`bottom`             | left and right only. On phones the picture stacks above the text.                                                                                                                    |
| `focus`, `overlay`, `height`              | `top`/`center`/`bottom`/`left`/`right`, 0 to 80 %, `auto`/`medium`/`tall` | background only. The text is white on a black overlay of that strength.                                                                                                              |
| `photoAlt`                                | text, up to 200                                                           | empty means the picture is only for looks                                                                                                                                            |
| `photo`                                   | a dealer-assets path, kind `about`                                        | uploaded through `lib/storage`, saved by its own action; never taken from the Home form                                                                                              |

- A dealer who never saved these settings gets them from older ones: the Classic theme's photo panel (`aboutStyle: photoPanel` with `aboutPhoto`) becomes `background`. Uploading a new picture moves it into `home_sections` and clears `theme.aboutPhoto`.
- Contrast: on `left`, `right` and `none` the text uses the site's own colours (4.5:1 by the palette rules). On `background`, Settings reads a small copy of the picture and works out white text against its bright end (90th percentile) under the chosen overlay. Below 4.5:1 it shows a warning and the overlay needed.
- Settings shows a live preview drawn by the same component as the site (`components/site/AboutBlock.tsx`).
- Pictures load lazily, with width and height set. Uploads are resized to 1920 px wide.

## 29. Deals

A deal is a row in `sales` (§24). The admin calls it a deal. Deals have their own menu item, apart from Customers: first the customer is added in Customers, then the deal picks them from the list. Its status shows as:

| `sales.status` | Shown as  | Meaning                                                           |
| -------------- | --------- | ----------------------------------------------------------------- |
| `draft`        | Open      | the contract form can be changed                                  |
| `final`        | Delivered | the contract is final and locked (§24.7)                          |
| `cancelled`    | Cancelled | kept for the records; can be opened again. A final deal never is. |

New columns on `sales` (migration `20261221155527_deals.sql`):

- `deal_type`: `cash`, `finance` or `lease`. A label only; the money rules do not change.
- `wholesale`: true for wholesale (WHL), false for retail (RL). A label only.
- `co_customer_id`: the second buyer, a customer of the same dealer (composite key with `dealer_id`), never the same as `customer_id`. Printed on the contract beside the first buyer, and in the "Co-Signer's Name" line. Final snapshots store it as `coPurchaser` (null in older snapshots).

**Create deal** (`/admin/sales/new`, `createDealSchema` in `lib/validation/deal.ts`):

- Details: deal date, deal type, status (always starts Open), retail or wholesale.
- Customers: primary (required) and secondary customer, each picked from a list of the dealer's saved customers (name and phone). A customer who is not in the list is added in Customers first.
- Inventory: one car that is not sold and has a VIN.
- Delivery: date, time, approved by and salesperson, picked from the dealer's team. Their names and registration numbers are copied into the deal's `details` (the contract's manager and salesperson lines).

The server checks every id belongs to the dealer before it saves. The customer pages do not list or start deals.

**Deals list** (`/admin/sales`): a search box (name, phone, email, VIN, stock number, car) and a table: first and last name, phone, email, car, VIN, stock #, odometer, type, deal date, RL / WHL, status, approved by, salesperson, created and modified dates. A delivered deal shows the names saved in its contract.

- Trade-in: "Deal has trade-in". When ticked: the traded car, its value (the contract's trade-in allowance), owing to, lien and payout. Unticking clears them on save. A draft saved before the switch shows the trade-in when any of its values is filled.
- Terms of settlement: selling price (the car's price when picked), extended warranty, up to 6 fee or accessory lines, licence fee, gasoline, lien registration fee, deposit, insurance.
- Financing (finance and lease deals, or a cash deal that has finance values): lien holder, interest rate, fixed or variable, term in months, frequency (weekly 52, bi-weekly 26, semi-monthly 24, monthly 12 a year), first payment date. Once a term is set, the app works out the amount financed (the total balance due), the payment, the number of payments (term × per year ÷ 12), the total of payments and the interest amount (`lib/finance/deal.ts`, `lib/sales/deal-plan.ts`). "Override finance calculation" lets staff type them instead. The server works them out again on save. The contract prints the payment under "{Frequency} payments", the rate with "variable" when it is, and the term as "60 monthly over 60 mo".
- Deal breakdown: every price line worked out as staff type, then the interest and payments.

All of it is stored in `details` (the contract form, §24.5); new keys have defaults so older drafts still open.

**Deal page**: an open deal has tabs: Deal (date, type, retail or wholesale, customers, car and delivery, people, insurance, warranty, comments), Trade in, Worksheet (terms of settlement, financing, breakdown) and Notes. One Save draft button saves the first three. Cancel deal, Delete draft and Finalize sit in the bar at the bottom. A cancelled deal shows a summary and Reopen deal.

**Notes**: the `notes` column on `sales` (up to 4,000 characters), for staff only and never printed. They can be changed on any deal, a delivered one too: the final-deal lock skips `notes` (migration `20261221171828_deal_notes.sql`).
