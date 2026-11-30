-- vehicles, photos, leads, reviews, team and pages (SPEC 4.2)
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
