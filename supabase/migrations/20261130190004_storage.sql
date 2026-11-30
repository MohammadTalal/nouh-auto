-- photo and asset buckets with per-dealer folder policies (SPEC 6)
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
