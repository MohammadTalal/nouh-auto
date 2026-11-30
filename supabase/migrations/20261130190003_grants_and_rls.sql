-- helpers, grants and every row level security policy (SPEC 5.1)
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
