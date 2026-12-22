-- The maker's own name for a car's colour, such as "Soul Red Crystal".
-- exterior_color and interior_color stay the plain colour that filters use.
alter table public.vehicles
  add column exterior_color_name text
    check (exterior_color_name is null or char_length(exterior_color_name) <= 40),
  add column interior_color_name text
    check (interior_color_name is null or char_length(interior_color_name) <= 40);
