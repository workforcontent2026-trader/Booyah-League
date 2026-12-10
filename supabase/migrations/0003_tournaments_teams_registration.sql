-- Phase 3: teams, invitations, tournament registration, participant views, and audit helper.
-- Run after 0002_auth_profiles.sql.
-- All membership and registration changes go through the functions below, which enforce the rules.

-- 1) Remove direct write paths so rules cannot be bypassed.
drop policy if exists registrations_open_insert on registrations;
drop policy if exists team_members_leader_insert on team_members;
drop policy if exists team_members_leader_delete on team_members;
drop policy if exists teams_create_own on teams;

-- 2) Team invitations.
create type invitation_status as enum ('pending', 'accepted', 'declined');

create table team_invitations (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams (id) on delete cascade,
  invited_user_id uuid not null references profiles (id) on delete cascade,
  invited_by uuid not null references profiles (id),
  status invitation_status not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz
);
create unique index one_pending_invite on team_invitations (team_id, invited_user_id) where status = 'pending';
alter table team_invitations enable row level security;
create policy invitations_party_select on team_invitations for select to authenticated
  using (invited_user_id = auth.uid() or public.is_team_leader(team_id) or public.is_staff());

-- 3) Team functions.
create or replace function public.create_team(p_name text, p_logo_url text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  v_name text := btrim(p_name);
  v_team uuid;
begin
  if me is null then raise exception 'Sign in to create a team' using errcode = '42501'; end if;
  if not exists (select 1 from profiles where id = me and account_status = 'active' and ff_uid is not null) then
    raise exception 'Add your Free Fire UID to your profile before creating a team';
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 40 then
    raise exception 'Team name must be 2 to 40 characters';
  end if;
  insert into teams (name, logo_url, created_by) values (v_name, nullif(btrim(p_logo_url), ''), me)
  returning id into v_team;
  insert into team_members (team_id, user_id, role) values (v_team, me, 'leader');
  return v_team;
end $$;

create or replace function public.invite_to_team(p_team uuid, p_username text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  target uuid;
  v_members int;
  v_invite uuid;
begin
  if not public.is_team_leader(p_team) then raise exception 'Only the team leader can invite players'; end if;
  select id into target from profiles where username = btrim(p_username) and account_status = 'active';
  if target is null then raise exception 'No active player has that username'; end if;
  if target = me then raise exception 'You are already the team leader'; end if;
  if exists (select 1 from team_members where team_id = p_team and user_id = target) then
    raise exception 'That player is already on the team';
  end if;
  select count(*) into v_members from team_members where team_id = p_team;
  if v_members >= 6 then raise exception 'Teams can have at most 6 members'; end if;

  insert into team_invitations (team_id, invited_user_id, invited_by)
  values (p_team, target, me) returning id into v_invite;
  return v_invite;
end $$;

create or replace function public.respond_to_invitation(p_invitation uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  inv team_invitations%rowtype;
  v_members int;
begin
  select * into inv from team_invitations where id = p_invitation for update;
  if not found or inv.invited_user_id <> me or inv.status <> 'pending' then
    raise exception 'Invitation not found or already answered';
  end if;

  if p_accept then
    if not exists (select 1 from profiles where id = me and account_status = 'active' and ff_uid is not null) then
      raise exception 'Add your Free Fire UID to your profile before joining a team';
    end if;
    select count(*) into v_members from team_members where team_id = inv.team_id;
    if v_members >= 6 then raise exception 'This team is full'; end if;
    insert into team_members (team_id, user_id, role) values (inv.team_id, me, 'member');
    update team_invitations set status = 'accepted', responded_at = now() where id = inv.id;
  else
    update team_invitations set status = 'declined', responded_at = now() where id = inv.id;
  end if;
end $$;

create or replace function public.remove_team_member(p_team uuid, p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  target_role team_role;
begin
  select role into target_role from team_members where team_id = p_team and user_id = p_user;
  if not found then raise exception 'That player is not on this team'; end if;

  if p_user = me then
    if target_role = 'leader' then
      raise exception 'Team leaders cannot leave. Remove the other members first, or ask an admin to help.';
    end if;
  elsif not public.is_team_leader(p_team) then
    raise exception 'Only the team leader can remove players';
  elsif target_role = 'leader' then
    raise exception 'The team leader cannot be removed';
  end if;

  delete from team_members where team_id = p_team and user_id = p_user;
end $$;

-- Roster with private fields. Visible only to team members and staff.
create or replace function public.team_roster(p_team uuid)
returns table (user_id uuid, username text, full_name text, ff_ign text, ff_uid text, role team_role)
language plpgsql security definer set search_path = public as $$
begin
  if not (public.is_team_member(p_team) or public.is_staff()) then
    raise exception 'Only team members can view this roster';
  end if;
  return query
    select tm.user_id, p.username, p.full_name, p.ff_ign, p.ff_uid, tm.role
    from team_members tm
    join profiles p on p.id = tm.user_id
    where tm.team_id = p_team
    order by tm.role, p.username;
end $$;

-- 4) Registration.
create or replace function public.register_for_tournament(
  p_tournament uuid,
  p_team uuid default null,
  p_user_ids uuid[] default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  t tournaments%rowtype;
  v_size int;
  v_eligible int;
  v_reg uuid;
begin
  if me is null then raise exception 'Sign in to register' using errcode = '42501'; end if;

  -- Lock the tournament row so concurrent registrations cannot overbook it.
  select * into t from tournaments where id = p_tournament for update;
  if not found or t.status = 'draft' then raise exception 'Tournament not found'; end if;
  if t.status <> 'registration_open' then raise exception 'Registration is not open for this tournament'; end if;
  if now() >= t.registration_deadline then raise exception 'The registration deadline has passed'; end if;

  v_size := case t.game_mode when 'solo' then 1 when 'duo' then 2 else 4 end;

  if t.game_mode = 'solo' then
    if p_team is not null then raise exception 'Solo tournaments do not use teams'; end if;
    p_user_ids := array[me];
  else
    if p_team is null then raise exception 'Choose a team for this tournament'; end if;
    if not public.is_team_leader(p_team) then raise exception 'Only the team leader can register this team'; end if;
    if p_user_ids is null or cardinality(p_user_ids) <> v_size then
      raise exception 'Select exactly % players for this tournament', v_size;
    end if;
    if (select count(distinct u) from unnest(p_user_ids) as u) <> v_size then
      raise exception 'Each player can be selected only once';
    end if;
    if exists (
      select 1 from unnest(p_user_ids) as u
      where not exists (select 1 from team_members tm where tm.team_id = p_team and tm.user_id = u)
    ) then
      raise exception 'Every selected player must be on this team';
    end if;
  end if;

  if (select count(*) from registrations where tournament_id = p_tournament and status in ('pending', 'confirmed'))
     >= t.max_entrants then
    raise exception 'This tournament is full';
  end if;

  select count(*) into v_eligible from profiles p
  where p.id = any(p_user_ids)
    and p.account_status = 'active'
    and p.ff_uid is not null
    and p.preferred_game = t.game_version
    and p.date_of_birth <= (current_date - make_interval(years => t.min_age));
  if v_eligible <> v_size then
    raise exception 'Every player needs an active account, a Free Fire UID, the game version for this tournament, and to be at least % years old', t.min_age;
  end if;

  if exists (
    select 1 from registration_players rp
    where rp.tournament_id = p_tournament and rp.is_active and rp.user_id = any(p_user_ids)
  ) then
    raise exception 'A selected player is already registered for this tournament';
  end if;

  insert into registrations (tournament_id, team_id, registered_by, status)
  values (p_tournament, p_team, me, 'confirmed')
  returning id into v_reg;

  insert into registration_players (registration_id, tournament_id, user_id, ff_uid, is_active)
  select v_reg, p_tournament, p.id, p.ff_uid, true
  from profiles p where p.id = any(p_user_ids);

  return v_reg;
end $$;

create or replace function public.cancel_registration(p_registration uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  r registrations%rowtype;
  t tournaments%rowtype;
begin
  select * into r from registrations where id = p_registration for update;
  if not found or (r.registered_by <> me and not public.is_staff()) then
    raise exception 'Registration not found';
  end if;
  if r.status not in ('pending', 'confirmed') then raise exception 'This registration is already closed'; end if;

  select * into t from tournaments where id = r.tournament_id;
  if not public.is_staff() and (t.status <> 'registration_open' or now() >= t.registration_deadline) then
    raise exception 'This registration can no longer be cancelled. Contact an organizer.';
  end if;

  update registrations set status = 'cancelled' where id = r.id;
  update registration_players set is_active = false where registration_id = r.id;
end $$;

-- Public participant list. Never returns UIDs or contact details.
create or replace function public.tournament_participants(p_tournament uuid)
returns table (display_name text, team_name text, status registration_status)
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from tournaments t where t.id = p_tournament and (t.status <> 'draft' or public.is_staff())) then
    return;
  end if;
  return query
    select coalesce(tm.name, pr.username), tm.name, r.status
    from registrations r
    left join teams tm on tm.id = r.team_id
    left join profiles pr on pr.id = r.registered_by
    where r.tournament_id = p_tournament and r.status = 'confirmed'
    order by r.created_at;
end $$;

create or replace function public.tournament_entry_count(p_tournament uuid)
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from registrations
  where tournament_id = p_tournament and status in ('pending', 'confirmed');
$$;

-- 5) Audit helper: admins record each change with a reason.
create or replace function public.admin_write_log(
  p_action text,
  p_entity_type text,
  p_entity_id text,
  p_reason text,
  p_before jsonb,
  p_after jsonb
) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  insert into admin_logs (actor_id, action, entity_type, entity_id, reason, before_state, after_state)
  values (auth.uid(), p_action, p_entity_type, p_entity_id, p_reason, p_before, p_after);
end $$;

-- 6) Lock execute permissions to the intended roles.
revoke execute on all functions in schema public from public;
grant execute on function public.create_team(text, text) to authenticated;
grant execute on function public.invite_to_team(uuid, text) to authenticated;
grant execute on function public.respond_to_invitation(uuid, boolean) to authenticated;
grant execute on function public.remove_team_member(uuid, uuid) to authenticated;
grant execute on function public.team_roster(uuid) to authenticated;
grant execute on function public.register_for_tournament(uuid, uuid, uuid[]) to authenticated;
grant execute on function public.cancel_registration(uuid) to authenticated;
grant execute on function public.admin_write_log(text, text, text, text, jsonb, jsonb) to authenticated;
grant execute on function public.tournament_participants(uuid) to anon, authenticated;
grant execute on function public.tournament_entry_count(uuid) to anon, authenticated;
grant execute on function public.is_staff() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_team_member(uuid) to authenticated;
grant execute on function public.is_team_leader(uuid) to authenticated;
