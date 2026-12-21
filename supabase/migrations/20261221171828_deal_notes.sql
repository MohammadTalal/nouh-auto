-- Deal notes (SPEC 29): staff-only text, never printed. They stay editable
-- after the contract is final. The lock keeps its earlier rule: a deleted car
-- may clear vehicle_id. Every other column of a final deal stays locked.
alter table public.sales
  add column notes text not null default ''
    check (char_length(notes) <= 4000);

create or replace function private.lock_final_sale()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'final' and (
    new.vehicle_id is not null and new.vehicle_id is distinct from old.vehicle_id
    or (to_jsonb(new) - 'vehicle_id' - 'notes' - 'updated_at')
       is distinct from (to_jsonb(old) - 'vehicle_id' - 'notes' - 'updated_at')
  ) then
    raise exception 'A final sale cannot be changed';
  end if;
  return new;
end;
$$;
