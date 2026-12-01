-- A bucket for each dealer's own home page background videos.
-- Separate from dealer-assets so images keep their small size limit.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('dealer-videos', 'dealer-videos', true, 20971520, array['video/mp4', 'video/webm'])
on conflict (id) do nothing;

-- same per-dealer folder rule as the photo buckets: the first folder is the dealer id
create policy storage_dealer_videos_read on storage.objects
for select to authenticated
using (
  bucket_id = 'dealer-videos'
  and private.is_dealer_member(((storage.foldername(name))[1])::uuid)
);

create policy storage_dealer_videos_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'dealer-videos'
  and private.is_dealer_member(((storage.foldername(name))[1])::uuid)
);

create policy storage_dealer_videos_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'dealer-videos'
  and private.is_dealer_member(((storage.foldername(name))[1])::uuid)
);
