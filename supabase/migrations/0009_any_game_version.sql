-- Players may register for either game version, whatever their preferred game is.
-- Replaces register_for_tournament with the game-version check removed.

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
    and p.date_of_birth <= (current_date - make_interval(years => t.min_age));
  if v_eligible <> v_size then
    raise exception 'Every player needs an active account, a Free Fire UID, and to be at least % years old', t.min_age;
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