-- daily view counts per car (SPEC 4.3)
create table public.vehicle_views (
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  dealer_id uuid not null references public.dealers (id) on delete cascade,
  day date not null default current_date,
  views integer not null default 0,
  primary key (vehicle_id, day)
);

create index vehicle_views_dealer_day_idx on public.vehicle_views (dealer_id, day);

-- adds one view for a public car; drafts and unknown ids are ignored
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
