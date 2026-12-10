-- Phase 6: public aggregate statistics for the home page.
-- Returns counts only. No names, UIDs, or contact details.
-- Run after 0004_matches_results_leaderboards.sql.

create or replace function public.platform_stats()
returns json
language sql
stable
security definer
set search_path = public
as $$
  select json_build_object(
    'players', (select count(*) from profiles where account_status = 'active'),
    'tournaments', (select count(*) from tournaments where status not in ('draft', 'cancelled')),
    'matches_completed', (select count(*) from matches where status = 'completed'),
    'registrations', (select count(*) from registrations where status = 'confirmed')
  );
$$;

revoke execute on function public.platform_stats() from public;
grant execute on function public.platform_stats() to anon, authenticated;