-- Admin tools and player statistics. No payment features.
-- Run after 0005_platform_stats.sql.

create table if not exists announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 120),
  body text not null check (char_length(body) between 3 and 2000),
  created_by uuid references profiles (id),
  created_at timestamptz not null default now()
);
alter table announcements enable row level security;
create policy announcements_public_select on announcements for select to anon, authenticated using (true);
grant select on announcements to anon, authenticated;

create or replace function public.admin_dashboard_stats()
returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Staff only' using errcode = '42501'; end if;
  return json_build_object(
    'users_total', (select count(*) from profiles),
    'users_active', (select count(*) from profiles where account_status = 'active'),
    'users_suspended', (select count(*) from profiles where account_status <> 'active'),
    'tournaments_total', (select count(*) from tournaments),
    'tournaments_upcoming', (select count(*) from tournaments where status in ('published', 'registration_open', 'registration_closed')),
    'tournaments_live', (select count(*) from tournaments where status = 'live'),
    'tournaments_completed', (select count(*) from tournaments where status = 'completed'),
    'registrations_confirmed', (select count(*) from registrations where status = 'confirmed'),
    'matches_completed', (select count(*) from matches where status = 'completed'),
    'disputes_open', (select count(*) from disputes where status = 'open')
  );
end $$;

create or replace function public.admin_set_account_status(p_user uuid, p_status text, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_caller_role text;
  v_before text;
  v_target_role text;
begin
  select role::text into v_caller_role from profiles where id = auth.uid() and account_status = 'active';
  if coalesce(v_caller_role, '') not in ('admin', 'super_admin') then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  if p_status not in ('active', 'suspended', 'banned') then raise exception 'Unknown status'; end if;
  if p_user = auth.uid() then raise exception 'You cannot change your own account status'; end if;
  if char_length(btrim(coalesce(p_reason, ''))) < 3 then raise exception 'Enter a reason'; end if;

  select account_status, role::text into v_before, v_target_role from profiles where id = p_user;
  if not found then raise exception 'User not found'; end if;
  if v_target_role in ('admin', 'super_admin') and v_caller_role <> 'super_admin' then
    raise exception 'Only super admins can change admin accounts';
  end if;

  update profiles set account_status = p_status where id = p_user;
  insert into admin_logs (actor_id, action, entity_type, entity_id, reason, before_state, after_state)
  values (auth.uid(), 'user.status', 'profile', p_user::text, p_reason,
          jsonb_build_object('account_status', v_before),
          jsonb_build_object('account_status', p_status));
end $$;

create or replace function public.admin_set_role(p_user uuid, p_role text, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare v_before text;
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'super_admin' and account_status = 'active') then
    raise exception 'Only super admins can change roles' using errcode = '42501';
  end if;
  if p_role not in ('player', 'moderator', 'admin', 'super_admin') then raise exception 'Unknown role'; end if;
  if p_user = auth.uid() then raise exception 'You cannot change your own role'; end if;
  if char_length(btrim(coalesce(p_reason, ''))) < 3 then raise exception 'Enter a reason'; end if;

  select role::text into v_before from profiles where id = p_user;
  if v_before is null then raise exception 'User not found'; end if;

  update profiles set role = p_role::user_role where id = p_user;
  insert into admin_logs (actor_id, action, entity_type, entity_id, reason, before_state, after_state)
  values (auth.uid(), 'user.role', 'profile', p_user::text, p_reason,
          jsonb_build_object('role', v_before),
          jsonb_build_object('role', p_role));
end $$;

create or replace function public.admin_set_registration_status(p_registration uuid, p_status text, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare r registrations%rowtype; v_before text;
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  if p_status not in ('confirmed', 'rejected', 'cancelled') then raise exception 'Unknown status'; end if;
  if char_length(btrim(coalesce(p_reason, ''))) < 3 then raise exception 'Enter a reason'; end if;

  select * into r from registrations where id = p_registration for update;
  if not found then raise exception 'Registration not found'; end if;
  v_before := r.status::text;

  update registrations set status = p_status::registration_status where id = r.id;
  update registration_players set is_active = (p_status = 'confirmed') where registration_id = r.id;

  insert into notifications (user_id, kind, title, body)
  values (r.registered_by, 'registration', 'Registration updated',
          'Your registration is now ' || p_status || '. Reason: ' || p_reason);

  insert into admin_logs (actor_id, action, entity_type, entity_id, reason, before_state, after_state)
  values (auth.uid(), 'registration.status', 'registration', r.id::text, p_reason,
          jsonb_build_object('status', v_before),
          jsonb_build_object('status', p_status));
end $$;

create or replace function public.publish_announcement(p_title text, p_body text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  if char_length(btrim(coalesce(p_title, ''))) < 3 or char_length(btrim(p_title)) > 120 then
    raise exception 'Title must be 3 to 120 characters';
  end if;
  if char_length(btrim(coalesce(p_body, ''))) < 3 or char_length(btrim(p_body)) > 2000 then
    raise exception 'Message must be 3 to 2000 characters';
  end if;

  insert into announcements (title, body, created_by)
  values (btrim(p_title), btrim(p_body), auth.uid())
  returning id into v_id;

  insert into notifications (user_id, kind, title, body)
  select id, 'announcement', btrim(p_title), btrim(p_body)
  from profiles where account_status = 'active';

  insert into admin_logs (actor_id, action, entity_type, entity_id, reason, before_state, after_state)
  values (auth.uid(), 'announcement.publish', 'announcement', v_id::text, null, null,
          jsonb_build_object('title', btrim(p_title)));

  return v_id;
end $$;

create or replace function public.my_stats()
returns json language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in to view your stats' using errcode = '42501'; end if;
  return json_build_object(
    'tournaments_joined', (select count(distinct tournament_id) from registration_players where user_id = me),
    'matches_played', (
      select count(distinct mr.match_id)
      from match_results mr
      join registration_players rp on rp.registration_id = mr.registration_id and rp.user_id = me
    ),
    'wins', (
      select count(*)
      from match_results mr
      join registration_players rp on rp.registration_id = mr.registration_id and rp.user_id = me
      where mr.placement = 1
    ),
    'total_kills', (select coalesce(sum(kills), 0) from match_player_stats where user_id = me),
    'upcoming_matches', (
      select count(*)
      from matches m
      join registration_players rp on rp.tournament_id = m.tournament_id and rp.user_id = me and rp.is_active
      where m.status = 'scheduled'
    )
  );
end $$;

revoke execute on function public.admin_dashboard_stats() from public;
revoke execute on function public.admin_set_account_status(uuid, text, text) from public;
revoke execute on function public.admin_set_role(uuid, text, text) from public;
revoke execute on function public.admin_set_registration_status(uuid, text, text) from public;
revoke execute on function public.publish_announcement(text, text) from public;
revoke execute on function public.my_stats() from public;
grant execute on function public.admin_dashboard_stats() to authenticated;
grant execute on function public.admin_set_account_status(uuid, text, text) to authenticated;
grant execute on function public.admin_set_role(uuid, text, text) to authenticated;
grant execute on function public.admin_set_registration_status(uuid, text, text) to authenticated;
grant execute on function public.publish_announcement(text, text) to authenticated;
grant execute on function public.my_stats() to authenticated;