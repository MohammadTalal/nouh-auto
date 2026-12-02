-- Customer reviews: manual and imported Google reviews (SPEC 26.3).

-- the old free-text source ("Facebook", ...) keeps its data under a new name
alter table public.reviews rename column source to source_label;

alter table public.reviews
  add column source text not null default 'manual'
    check (source in ('manual', 'google')),
  add column external_id text,
  add column author_photo_url text check (author_photo_url ~ '^https://'),
  add column reply_text text,
  add column removed_at timestamptz,
  add column featured_order smallint check (featured_order between 1 and 6),
  add column last_synced_at timestamptz,
  add constraint reviews_google_has_id
    check ((source = 'google') = (external_id is not null)),
  add constraint reviews_dealer_external_key unique (dealer_id, external_id);

-- the review rows now hold Google's text unchanged; keep a long review whole
create index reviews_dealer_source_idx on public.reviews (dealer_id, source);

-- Staff may only publish, unpublish and feature a Google review. Its text,
-- stars, author and dates come from Google and are never edited (SPEC 26.2).
create function private.guard_google_review()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'service_role' then
    return coalesce(new, old);
  end if;
  if tg_op = 'INSERT' and new.source = 'google' then
    raise exception 'Google reviews come only from the import';
  end if;
  if tg_op = 'DELETE' and old.source = 'google' then
    raise exception 'A Google review cannot be deleted by hand';
  end if;
  if tg_op = 'UPDATE' and old.source = 'google' and (
    new.author, new.rating, new.body, new.source, new.external_id,
    new.author_photo_url, new.reply_text, new.review_date, new.removed_at,
    new.last_synced_at, new.dealer_id, new.source_label
  ) is distinct from (
    old.author, old.rating, old.body, old.source, old.external_id,
    old.author_photo_url, old.reply_text, old.review_date, old.removed_at,
    old.last_synced_at, old.dealer_id, old.source_label
  ) then
    raise exception 'A Google review can only be published or featured';
  end if;
  if tg_op = 'UPDATE' and new.source <> old.source then
    raise exception 'The source of a review cannot change';
  end if;
  if tg_op = 'UPDATE' and new.removed_at is not null and new.is_published then
    raise exception 'A review removed on Google cannot be published';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger reviews_guard_google
before insert or update or delete on public.reviews
for each row execute function private.guard_google_review();

-- the public sees published reviews that are still on Google
drop policy reviews_public_read on public.reviews;
create policy reviews_public_read on public.reviews
for select to anon, authenticated
using (is_published and removed_at is null);

-- the dealer's Google page, for the attribution link (public)
alter table public.dealers add column google_maps_url text
  check (google_maps_url ~ '^https://');

-- the Google connection; the token is encrypted (SPEC 26.5)
alter table public.dealer_private
  add column google_refresh_token text,
  add column google_account text,
  add column google_location text,
  add column google_location_title text,
  add column google_connected_by uuid references auth.users (id) on delete set null,
  add column google_rating numeric(2, 1),
  add column google_review_count integer,
  add column google_synced_at timestamptz,
  add column google_sync_error text;

-- no browser and no staff query may read the token, not even encrypted:
-- members get every other column by name
revoke select, update on public.dealer_private from authenticated;
grant select (
  dealer_id, lead_emails, internal_notes, updated_at, google_account,
  google_location, google_location_title, google_connected_by, google_rating,
  google_review_count, google_synced_at, google_sync_error
) on public.dealer_private to authenticated;
grant update (lead_emails, internal_notes) on public.dealer_private to authenticated;

-- connect and disconnect run as the signed-in member: these two functions
-- check membership and write the token, so no secret key is needed for them
create function public.set_google_connection(
  target_dealer uuid,
  token_cipher text,
  account text,
  location text,
  location_title text,
  maps_url text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_dealer_member(target_dealer) then
    raise exception 'not a member of this dealer';
  end if;
  update public.dealer_private
  set google_refresh_token = token_cipher,
      google_account = account,
      google_location = location,
      google_location_title = location_title,
      google_connected_by = (select auth.uid()),
      google_sync_error = null
  where dealer_id = target_dealer;
  update public.dealers
  set google_maps_url = case when maps_url ~ '^https://' then maps_url end
  where id = target_dealer;
end;
$$;

-- returns the encrypted token it removed, so the server can ask Google to revoke it
create function public.clear_google_connection(target_dealer uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed text;
begin
  if not private.is_dealer_member(target_dealer) then
    raise exception 'not a member of this dealer';
  end if;
  select google_refresh_token into removed
  from public.dealer_private where dealer_id = target_dealer;
  update public.dealer_private
  set google_refresh_token = null,
      google_account = null,
      google_location = null,
      google_location_title = null,
      google_connected_by = null,
      google_sync_error = null
  where dealer_id = target_dealer;
  return removed;
end;
$$;

revoke all on function public.set_google_connection(uuid, text, text, text, text, text) from public, anon;
revoke all on function public.clear_google_connection(uuid) from public, anon;
grant execute on function public.set_google_connection(uuid, text, text, text, text, text) to authenticated;
grant execute on function public.clear_google_connection(uuid) to authenticated;
