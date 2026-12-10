-- Phase 4: match management, room credentials, scored results, disputes, notifications, leaderboards.
-- Run after 0003_tournaments_teams_registration.sql.

-- 1) Room credentials: no direct client access at all. Only the functions below can read them.
revoke all on room_credentials from anon, authenticated;

-- 2) Disputes.
create type dispute_status as enum ('open', 'resolved', 'rejected');

create table disputes (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references matches (id) on delete cascade,
  registration_id uuid not null references registrations (id) on delete cascade,
  reporter_id uuid not null references profiles (id),
  reason text not null check (char_length(reason) between 10 and 1000),
  evidence_url text check (evidence_url is null or evidence_url like 'https://%'),
  status dispute_status not null default 'open',
  resolution text,
  resolved_by uuid references profiles (id),
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create index disputes_status_idx on disputes (status, created_at desc);
alter table disputes enable row level security;

create policy disputes_select on disputes for select to authenticated
  using (reporter_id = auth.uid() or public.is_staff());

-- Only a player on a confirmed roster can file, and only after the match has published results.
create policy disputes_insert on disputes for insert to authenticated
  with check (
    reporter_id = auth.uid()
    and exists (
      select 1
      from registration_players rp
      join matches m on m.id = disputes.match_id
      where rp.registration_id = disputes.registration_id
        and rp.user_id = auth.uid()
        and rp.is_active
        and rp.tournament_id = m.tournament_id
        and m.status = 'completed'
    )
  );

create policy disputes_staff_update on disputes for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- 3) Notifications for every active participant in a tournament.
create or replace function public.notify_participants(p_tournament uuid, p_kind text, p_title text, p_body text)
returns void language sql security definer set search_path = public as $$
  insert into notifications (user_id, kind, title, body)
  select distinct rp.user_id, p_kind, p_title, p_body
  from registration_players rp
  join registrations r on r.id = rp.registration_id
  where rp.tournament_id = p_tournament and rp.is_active and r.status = 'confirmed';
$$;

-- 4) Room credentials: admins save encrypted values. Participants read them inside the time window.
create or replace function public.set_room_credentials(
  p_match uuid,
  p_room_id text,
  p_ciphertext text,
  p_reveal_at timestamptz,
  p_expires_at timestamptz
) returns void language plpgsql security definer set search_path = public as $$
declare
  m matches%rowtype;
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  if p_expires_at <= p_reveal_at then raise exception 'Availability must end after it starts'; end if;

  select * into m from matches where id = p_match;
  if not found then raise exception 'Match not found'; end if;

  insert into room_credentials (match_id, room_id, room_password_ciphertext, reveal_at, expires_at, updated_by)
  values (p_match, p_room_id, p_ciphertext, p_reveal_at, p_expires_at, auth.uid())
  on conflict (match_id) do update set
    room_id = excluded.room_id,
    room_password_ciphertext = excluded.room_password_ciphertext,
    reveal_at = excluded.reveal_at,
    expires_at = excluded.expires_at,
    updated_by = excluded.updated_by,
    updated_at = now();

  -- The password itself is never written to the audit log.
  insert into admin_logs (actor_id, action, entity_type, entity_id, reason, before_state, after_state)
  values (auth.uid(), 'room.set', 'match', p_match::text, null, null,
          jsonb_build_object('reveal_at', p_reveal_at, 'expires_at', p_expires_at));

  perform public.notify_participants(
    m.tournament_id,
    'room',
    'Room details posted',
    'Room ID and password are on your match page during the listed availability window.'
  );
end $$;

create or replace function public.get_room_credentials(p_match uuid)
returns table (room_id text, room_password_ciphertext text, reveal_at timestamptz, expires_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  v_tournament uuid;
  rc room_credentials%rowtype;
begin
  if me is null then raise exception 'Sign in to view room details' using errcode = '42501'; end if;

  select tournament_id into v_tournament from matches where id = p_match;
  if v_tournament is null then raise exception 'Match not found'; end if;

  if not exists (
    select 1
    from registration_players rp
    join registrations r on r.id = rp.registration_id
    where rp.tournament_id = v_tournament
      and rp.user_id = me
      and rp.is_active
      and r.status = 'confirmed'
  ) then
    raise exception 'Room details are only available to confirmed participants';
  end if;

  select * into rc from room_credentials where match_id = p_match;
  if not found then raise exception 'Room details have not been posted yet'; end if;
  if now() < rc.reveal_at then
    raise exception 'Room details open at %', to_char(rc.reveal_at at time zone 'Asia/Kolkata', 'DD Mon YYYY, HH24:MI') || ' IST';
  end if;
  if now() >= rc.expires_at then
    raise exception 'Room details are no longer available';
  end if;

  return query select rc.room_id, rc.room_password_ciphertext, rc.reveal_at, rc.expires_at;
end $$;

-- 5) Results: points are calculated here from the tournament's stored scoring rules.
create or replace function public.record_match_results(p_match uuid, p_entries jsonb, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare
  m matches%rowtype;
  rules scoring_rules%rowtype;
  e jsonb;
  pl jsonb;
  reg registrations%rowtype;
  v_result_id uuid;
  v_place int;
  v_kills int;
  v_pp int;
  v_kp int;
  v_player_kills int;
  v_before jsonb;
  v_after jsonb;
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  if p_reason is null or char_length(btrim(p_reason)) < 3 then
    raise exception 'Enter a short reason for this result entry';
  end if;
  if jsonb_typeof(p_entries) <> 'array' or jsonb_array_length(p_entries) = 0 then
    raise exception 'Enter at least one result';
  end if;

  select * into m from matches where id = p_match;
  if not found then raise exception 'Match not found'; end if;
  if m.status = 'cancelled' then raise exception 'A cancelled match cannot have results'; end if;

  select * into rules from scoring_rules where tournament_id = m.tournament_id;
  if not found then raise exception 'This tournament has no scoring rules'; end if;

  select coalesce(jsonb_agg(to_jsonb(mr) order by mr.placement), '[]'::jsonb)
    into v_before from match_results mr where mr.match_id = p_match;

  delete from match_results where match_id = p_match;

  for e in select value from jsonb_array_elements(p_entries) loop
    v_place := (e->>'placement')::int;
    v_kills := (e->>'kills')::int;
    if v_place < 1 or v_kills < 0 or v_kills > 99 then
      raise exception 'Placement and kills are out of range';
    end if;

    select * into reg from registrations
    where id = (e->>'registration_id')::uuid and tournament_id = m.tournament_id;
    if not found then raise exception 'A result belongs to a registration outside this tournament'; end if;
    if reg.status <> 'confirmed' then raise exception 'Only confirmed registrations can have results'; end if;

    v_pp := coalesce(rules.placement_points[v_place], 0);
    v_kp := v_kills * rules.kill_points;

    insert into match_results (match_id, registration_id, placement, kills, placement_points, kill_points, total_points, recorded_by)
    values (p_match, reg.id, v_place, v_kills, v_pp, v_kp, v_pp + v_kp, auth.uid())
    returning id into v_result_id;

    v_player_kills := 0;
    for pl in select value from jsonb_array_elements(coalesce(e->'players', '[]'::jsonb)) loop
      if not exists (
        select 1 from registration_players rp
        where rp.registration_id = reg.id and rp.user_id = (pl->>'user_id')::uuid
      ) then
        raise exception 'A player listed under a squad is not on that squad';
      end if;
      insert into match_player_stats (match_result_id, user_id, kills)
      values (v_result_id, (pl->>'user_id')::uuid, (pl->>'kills')::int);
      v_player_kills := v_player_kills + (pl->>'kills')::int;
    end loop;

    if jsonb_array_length(coalesce(e->'players', '[]'::jsonb)) > 0 and v_player_kills <> v_kills then
      raise exception 'Player kills must add up to the squad total (% entered, % expected)', v_player_kills, v_kills;
    end if;
  end loop;

  update matches set status = 'completed' where id = p_match;

  select coalesce(jsonb_agg(to_jsonb(mr) order by mr.placement), '[]'::jsonb)
    into v_after from match_results mr where mr.match_id = p_match;

  insert into admin_logs (actor_id, action, entity_type, entity_id, reason, before_state, after_state)
  values (auth.uid(), 'match.results', 'match', p_match::text, p_reason, v_before, v_after);

  perform public.notify_participants(
    m.tournament_id, 'results', 'Results published', 'Results for a match in your tournament are now available.'
  );
end $$;

-- 6) Public results and leaderboards. No personal or contact data is returned.
create or replace function public.tournament_results(p_tournament uuid)
returns table (
  registration_id uuid,
  display_name text,
  match_id uuid,
  placement int,
  kills int,
  placement_points int,
  kill_points int,
  total_points int
) language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from tournaments t where t.id = p_tournament and (t.status <> 'draft' or public.is_staff())) then
    return;
  end if;
  return query
    select mr.registration_id,
           coalesce(tm.name, pr.username),
           mr.match_id,
           mr.placement,
           mr.kills,
           mr.placement_points,
           mr.kill_points,
           mr.total_points
    from match_results mr
    join matches m on m.id = mr.match_id
    join registrations r on r.id = mr.registration_id
    left join teams tm on tm.id = r.team_id
    left join profiles pr on pr.id = r.registered_by
    where m.tournament_id = p_tournament and m.status = 'completed'
    order by m.round_number, m.match_number, mr.placement;
end $$;

create or replace function public.player_kill_leaderboard(p_since timestamptz default null)
returns table (user_id uuid, username text, matches_played int, total_kills int)
language sql stable security definer set search_path = public as $$
  select p.id, p.username, count(distinct mr.match_id)::int, sum(mps.kills)::int
  from match_player_stats mps
  join match_results mr on mr.id = mps.match_result_id
  join matches m on m.id = mr.match_id and m.status = 'completed'
  join profiles p on p.id = mps.user_id
  where p.account_status = 'active'
    and (p_since is null or coalesce(m.scheduled_at, m.created_at) >= p_since)
  group by p.id, p.username
  order by sum(mps.kills) desc, p.username
  limit 100;
$$;

create or replace function public.team_leaderboard(p_since timestamptz default null)
returns table (team_id uuid, team_name text, matches_played int, wins int, total_points int, total_kills int)
language sql stable security definer set search_path = public as $$
  select t.id,
         t.name,
         count(distinct mr.match_id)::int,
         (count(*) filter (where mr.placement = 1))::int,
         sum(mr.total_points)::int,
         sum(mr.kills)::int
  from match_results mr
  join registrations r on r.id = mr.registration_id
  join teams t on t.id = r.team_id
  join matches m on m.id = mr.match_id and m.status = 'completed'
  where p_since is null or coalesce(m.scheduled_at, m.created_at) >= p_since
  group by t.id, t.name
  order by sum(mr.total_points) desc, t.name
  limit 100;
$$;

-- 7) Lock execute permissions. Functions are callable only where listed.
revoke execute on all functions in schema public from public;
grant execute on function public.set_room_credentials(uuid, text, text, timestamptz, timestamptz) to authenticated;
grant execute on function public.get_room_credentials(uuid) to authenticated;
grant execute on function public.record_match_results(uuid, jsonb, text) to authenticated;
grant execute on function public.tournament_results(uuid) to anon, authenticated;
grant execute on function public.player_kill_leaderboard(timestamptz) to anon, authenticated;
grant execute on function public.team_leaderboard(timestamptz) to anon, authenticated;
grant execute on function public.is_staff() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
