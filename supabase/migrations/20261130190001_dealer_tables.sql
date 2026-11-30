-- enums, dealer tables and their triggers (SPEC 4.1)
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
