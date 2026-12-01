-- A car that is on a final contract could not be deleted: removing it clears
-- the sale's vehicle_id, and the lock on final sales refused that change.
-- The lock now lets the link to the car be cleared and nothing else.
create or replace function private.lock_final_sale()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'final' and (
    new.vehicle_id is not null and new.vehicle_id is distinct from old.vehicle_id
    or (to_jsonb(new) - 'vehicle_id' - 'updated_at')
       is distinct from (to_jsonb(old) - 'vehicle_id' - 'updated_at')
  ) then
    raise exception 'A final sale cannot be changed';
  end if;
  return new;
end;
$$;
