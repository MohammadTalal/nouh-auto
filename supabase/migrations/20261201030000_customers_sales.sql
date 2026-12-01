-- Customers and the used vehicle sales contract (SPEC 24).
-- Personal data: dealer members only, never public.

-- the contract header and each staff member's printed name
alter table public.dealers
  add column fax text,
  add column tax_id text,
  add column dealer_registration_number text,
  -- the contract's fixed paragraphs; null means the platform's defaults
  add column contract_text jsonb;

alter table public.dealer_users
  add column full_name text,
  add column registration_number text;

-- a user edits their own printed name and registration number, nothing else
grant update (full_name, registration_number) on public.dealer_users to authenticated;

create policy dealer_users_update_own_profile on public.dealer_users
for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

-- the team list now carries those two values, for the manager picker
drop function public.dealer_team(uuid);

create function public.dealer_team(target_dealer uuid)
returns table (
  user_id uuid,
  email text,
  role public.dealer_role,
  joined_at timestamptz,
  full_name text,
  registration_number text
)
language sql
stable
security definer
set search_path = ''
as $$
  select du.user_id, u.email::text, du.role, du.created_at,
         du.full_name, du.registration_number
  from public.dealer_users du
  join auth.users u on u.id = du.user_id
  where du.dealer_id = target_dealer
    and private.is_dealer_member(target_dealer)
  order by du.created_at;
$$;

revoke all on function public.dealer_team(uuid) from public, anon;
grant execute on function public.dealer_team(uuid) to authenticated;

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (id) on delete cascade,
  first_name text not null,
  middle_name text,
  last_name text not null,
  address_line text,
  city text,
  province text,
  postal_code text,
  phone text,
  email text,
  licence_number text,
  licence_expiry date,
  -- a path in the private bucket, never a public URL
  licence_photo_path text,
  -- soft delete: the row stays so final contracts keep their customer
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, dealer_id)
);

create index customers_dealer_name_idx
  on public.customers (dealer_id, last_name, first_name);

create trigger customers_set_updated_at
before update on public.customers
for each row execute function private.set_updated_at();

create type public.sale_status as enum ('draft', 'final');

-- a sale's customer and car must belong to the sale's own dealer
alter table public.vehicles
  add constraint vehicles_id_dealer_key unique (id, dealer_id);

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (id) on delete cascade,
  customer_id uuid not null,
  vehicle_id uuid,
  status public.sale_status not null default 'draft',
  sale_date date not null,
  -- every value staff typed on the sale form
  details jsonb not null default '{}',
  -- everything the printed contract needs, written once at Finalize
  snapshot jsonb,
  finalized_at timestamptz,
  finalized_by uuid references auth.users (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (customer_id, dealer_id)
    references public.customers (id, dealer_id) on delete restrict,
  -- deleting a car keeps its sales; only the link goes
  foreign key (vehicle_id, dealer_id)
    references public.vehicles (id, dealer_id) on delete set null (vehicle_id),
  check (status = 'draft' or (snapshot is not null and finalized_at is not null))
);

create index sales_dealer_created_idx on public.sales (dealer_id, created_at desc);
create index sales_customer_idx on public.sales (customer_id);

create trigger sales_set_updated_at
before update on public.sales
for each row execute function private.set_updated_at();

-- a final contract is the record of a sale: nothing may change it
create function private.lock_final_sale()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'final' then
    raise exception 'A final sale cannot be changed';
  end if;
  return new;
end;
$$;

create trigger sales_lock_final
before update on public.sales
for each row execute function private.lock_final_sale();

alter table public.customers enable row level security;
alter table public.sales enable row level security;

grant all on public.customers, public.sales to service_role;
-- no delete on customers: a customer is only ever marked as deleted
grant select, insert, update on public.customers to authenticated;
grant select, insert, update, delete on public.sales to authenticated;

create policy customers_member_read on public.customers
for select to authenticated
using (private.is_dealer_member(dealer_id));

create policy customers_member_insert on public.customers
for insert to authenticated
with check (private.is_dealer_member(dealer_id));

create policy customers_member_update on public.customers
for update to authenticated
using (private.is_dealer_member(dealer_id))
with check (private.is_dealer_member(dealer_id));

create policy sales_member_read on public.sales
for select to authenticated
using (private.is_dealer_member(dealer_id));

create policy sales_member_insert on public.sales
for insert to authenticated
with check (private.is_dealer_member(dealer_id) and status = 'draft');

create policy sales_member_update on public.sales
for update to authenticated
using (private.is_dealer_member(dealer_id))
with check (private.is_dealer_member(dealer_id));

-- only a draft can be deleted
create policy sales_member_delete_draft on public.sales
for delete to authenticated
using (private.is_dealer_member(dealer_id) and status = 'draft');

-- Licence photos: a private bucket. Files are shown through short-lived signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('customer-documents', 'customer-documents', false, 5242880, array['image/webp', 'image/jpeg'])
on conflict (id) do nothing;

create policy storage_customer_documents_read on storage.objects
for select to authenticated
using (
  bucket_id = 'customer-documents'
  and private.is_dealer_member(((storage.foldername(name))[1])::uuid)
);

create policy storage_customer_documents_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'customer-documents'
  and private.is_dealer_member(((storage.foldername(name))[1])::uuid)
);

create policy storage_customer_documents_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'customer-documents'
  and private.is_dealer_member(((storage.foldername(name))[1])::uuid)
);
