-- More car details, like the dealer's old admin: tags shown on the site,
-- used or new, the date the car came into stock, whether the VIN is shown,
-- the Ontario disclosure answers, and links to more documents.
alter table public.vehicles
  add column tags text[] not null default '{}'
    check (cardinality(tags) <= 6),
  add column condition text not null default 'used'
    check (condition in ('used', 'new')),
  add column in_stock_on date,
  add column show_vin boolean not null default true,
  -- { brand, answers: { key: "yes" | "no" }, appraisalOdometerKm, repairsTotalCents }
  add column disclosure_details jsonb not null default '{}'::jsonb
    check (jsonb_typeof(disclosure_details) = 'object'),
  add column repair_report_url text
    check (repair_report_url is null or repair_report_url ~ '^https://'),
  add column window_sticker_url text
    check (window_sticker_url is null or window_sticker_url ~ '^https://'),
  add column video_url text
    check (video_url is null or video_url ~ '^https://');

-- cars already in stock keep the day they were added
update public.vehicles set in_stock_on = created_at::date;

alter table public.vehicles
  alter column in_stock_on set default current_date,
  alter column in_stock_on set not null;
