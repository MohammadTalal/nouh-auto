-- Team invitations: a member invites someone by email; the invited person
-- opens a private link, sets a password and becomes staff of that dealer.

create table public.dealer_invites (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (id) on delete cascade,
  email text not null check (email = lower(email) and length(email) <= 254),
  -- only a hash of the secret in the link is stored
  token_hash text not null unique,
  invited_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  accepted_at timestamptz
);

create index dealer_invites_dealer_idx on public.dealer_invites (dealer_id);

alter table public.dealer_invites enable row level security;

grant all on public.dealer_invites to service_role;
grant select, insert, delete on public.dealer_invites to authenticated;

-- members see, create and withdraw their own dealer's invitations; nobody else can
create policy dealer_invites_member_read on public.dealer_invites
for select to authenticated
using (private.is_dealer_member(dealer_id));

create policy dealer_invites_member_insert on public.dealer_invites
for insert to authenticated
with check (
  private.is_dealer_member(dealer_id)
  and invited_by = (select auth.uid())
  and accepted_at is null
);

create policy dealer_invites_member_delete on public.dealer_invites
for delete to authenticated
using (private.is_dealer_member(dealer_id));

-- A member may remove a staff member of their dealer, but never an owner and
-- never themselves, so a dealer cannot be left with nobody able to sign in.
grant delete on public.dealer_users to authenticated;

create policy dealer_users_remove_staff on public.dealer_users
for delete to authenticated
using (
  private.is_dealer_member(dealer_id)
  and role = 'staff'
  and user_id <> (select auth.uid())
);

-- The team of one dealer with email addresses, for its members only.
-- Emails live in auth.users, which the app cannot read directly.
create function public.dealer_team(target_dealer uuid)
returns table (user_id uuid, email text, role public.dealer_role, joined_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select du.user_id, u.email::text, du.role, du.created_at
  from public.dealer_users du
  join auth.users u on u.id = du.user_id
  where du.dealer_id = target_dealer
    and private.is_dealer_member(target_dealer)
  order by du.created_at;
$$;

revoke all on function public.dealer_team(uuid) from public, anon;
grant execute on function public.dealer_team(uuid) to authenticated;

-- What the invitation page may know before sign-in: the dealer and the email
-- of an invitation that is still open. The caller must hold the secret's hash.
create function public.invite_lookup(secret_hash text)
returns table (dealer_id uuid, email text)
language sql
stable
security definer
set search_path = ''
as $$
  select di.dealer_id, di.email
  from public.dealer_invites di
  where di.token_hash = secret_hash
    and di.accepted_at is null
    and di.expires_at > now();
$$;

revoke all on function public.invite_lookup(text) from public;
grant execute on function public.invite_lookup(text) to anon, authenticated;
