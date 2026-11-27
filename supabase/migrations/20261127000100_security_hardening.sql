-- Security hardening
-- 1. Least-privilege grants: Supabase's default privileges give anon/authenticated ALL
--    (incl. TRUNCATE, which RLS does not cover) on new public tables. Reset and grant
--    only what the app needs.
-- 2. Tamper-proof usage metering: quota is counted from an append-only usage ledger
--    (not from analyses, which users can delete), and slots are claimed atomically
--    so parallel requests can't overspend the monthly limit.

-- ---------------------------------------------------------------------------
-- 1. Least-privilege grants
-- ---------------------------------------------------------------------------
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (full_name) on table public.profiles to authenticated;

revoke all on table public.analyses from anon, authenticated;
grant select, delete on table public.analyses to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Usage ledger
-- ---------------------------------------------------------------------------
create table public.usage_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index usage_events_user_id_created_at_idx
  on public.usage_events (user_id, created_at desc);

alter table public.usage_events enable row level security;

create policy "Users can read their own usage"
  on public.usage_events for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Read-only for users; only the server (service role) writes usage.
revoke all on table public.usage_events from anon, authenticated;
grant select on table public.usage_events to authenticated;

-- Atomically claims one usage slot if the user is under p_limit since p_since.
-- Returns the usage_event id, or null when the quota is exhausted.
-- A per-user transaction-scoped advisory lock serialises concurrent claims.
create or replace function public.claim_usage_slot(
  p_user_id uuid,
  p_limit integer,
  p_since timestamptz
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_used integer;
  v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  select count(*) into v_used
  from public.usage_events
  where user_id = p_user_id
    and created_at >= p_since;

  if v_used >= p_limit then
    return null;
  end if;

  insert into public.usage_events (user_id)
  values (p_user_id)
  returning id into v_id;

  return v_id;
end;
$$;

-- Only callable by the server. Without this, any signed-in user could call it via the Data API.
revoke execute on function public.claim_usage_slot(uuid, integer, timestamptz)
  from public, anon, authenticated;
grant execute on function public.claim_usage_slot(uuid, integer, timestamptz)
  to service_role;
