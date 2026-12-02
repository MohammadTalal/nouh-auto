-- The dealer's Google Place ID, for its Google reviews (SPEC 26).
-- Public information; Google allows storing place IDs for good.
alter table public.dealers
  add column google_place_id text
  check (
    length(google_place_id) between 10 and 300
    and google_place_id ~ '^[A-Za-z0-9_-]+$'
  );
