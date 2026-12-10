-- BOOYAH LEAGUE core schema (Phase 1).
-- Free tournaments only. Participant payments, wallets and withdrawals are intentionally
-- absent until legal clearance. The paid-entry column below is locked to 0 by a check constraint.

create extension if not exists pgcrypto;

-- ---------- enums ----------
create type user_role as enum ('player', 'moderator', 'admin', 'super_admin');
create type game_version as enum ('free_fire', 'free_fire_max');
create type game_mode as enum ('solo', 'duo', 'squad');
create type tournament_format as enum ('single_match', 'multi_round', 'league', 'knockout', 'custom');
create type tournament_status as enum (
  'draft', 'published', 'registration_open', 'registration_closed', 'live', 'completed', 'cancelled'
);
create type registration_status as enum ('pending', 'confirmed', 'rejected', 'cancelled');
create type team_role as enum ('leader', 'member');

-- ---------- helpers ----------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- profiles ----------
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  full_name text not null check (char_length(full_name) between 2 and 80),
  avatar_url text,
  phone text,
  country text not null default 'IN',
  state text,
  date_of_birth date not null,
  preferred_game game_version not null default 'free_fire',
  ff_ign text check (ff_ign is null or char_length(ff_ign) between 2 and 20),
  ff_uid text check (ff_uid is null or ff_uid ~ '^[0-9]{6,20}$'),
  role user_role not null default 'player',
  account_status text not null default 'active' check (account_status in ('active', 'suspended', 'banned')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_touch before update on profiles
  for each row execute function public.touch_updated_at();

-- Players may edit their own profile fields but never role or account_status.
revoke update on profiles from authenticated, anon;
grant update (username, full_name, avatar_url, phone, state, preferred_game, ff_ign, ff_uid, updated_at)
  on profiles to authenticated;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles
    where id = auth.uid()
      and role in ('moderator', 'admin', 'super_admin')
      and account_status = 'active'
  );
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles
    where id = auth.uid()
      and role in ('admin', 'super_admin')
      and account_status = 'active'
  );
$$;

-- Public-safe view: exposes only non-sensitive fields for leaderboards and team cards.
create or replace view public_player_cards as
  select id, username, avatar_url, country, state from profiles where account_status = 'active';
grant select on public_player_cards to anon, authenticated;

-- ---------- teams ----------
create table teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 40),
  logo_url text,
  created_by uuid not null references profiles (id),
  created_at timestamptz not null default now()
);
create unique index teams_name_lower_idx on teams (lower(name));

create table team_members (
  team_id uuid not null references teams (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  role team_role not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);
create unique index one_leader_per_team on team_members (team_id) where role = 'leader';

-- No two members of one team may share a Free Fire UID.
create or replace function public.check_team_uid_unique()
returns trigger language plpgsql as $$
declare
  new_uid text;
begin
  select ff_uid into new_uid from profiles where id = new.user_id;
  if new_uid is null then
    return new;
  end if;
  if exists (
    select 1
    from team_members tm
    join profiles p on p.id = tm.user_id
    where tm.team_id = new.team_id
      and tm.user_id <> new.user_id
      and p.ff_uid = new_uid
  ) then
    raise exception 'Duplicate Free Fire UID within this team';
  end if;
  return new;
end $$;

create trigger team_members_uid_check before insert on team_members
  for each row execute function public.check_team_uid_unique();

create or replace function public.is_team_member(p_team uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from team_members where team_id = p_team and user_id = auth.uid());
$$;

create or replace function public.is_team_leader(p_team uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from team_members where team_id = p_team and user_id = auth.uid() and role = 'leader');
$$;

-- ---------- tournaments ----------
create table tournaments (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,80}$'),
  title text not null check (char_length(title) between 3 and 120),
  description text,
  banner_url text,
  game_version game_version not null,
  game_mode game_mode not null,
  format tournament_format not null,
  map_name text,
  -- Paid entry is disabled. Remove this constraint only after legal clearance and a feature-flag change.
  entry_fee_paise integer not null default 0 check (entry_fee_paise = 0),
  max_entrants integer not null check (max_entrants between 2 and 500),
  min_age integer not null default 13 check (min_age between 0 and 99),
  registration_deadline timestamptz not null,
  starts_at timestamptz not null,
  rules_md text,
  status tournament_status not null default 'draft',
  organizer_id uuid references profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (registration_deadline <= starts_at)
);
create index tournaments_status_idx on tournaments (status, starts_at);
create trigger tournaments_touch before update on tournaments
  for each row execute function public.touch_updated_at();

create table scoring_rules (
  tournament_id uuid primary key references tournaments (id) on delete cascade,
  placement_points integer[] not null,
  kill_points integer not null default 1 check (kill_points >= 0),
  tiebreak text[] not null,
  updated_at timestamptz not null default now()
);

-- ---------- registrations ----------
create table registrations (
  id uuid primary key default gen_random_uuid(),
  registration_code text not null unique default ('BL-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8))),
  tournament_id uuid not null references tournaments (id) on delete cascade,
  team_id uuid references teams (id),
  registered_by uuid not null references profiles (id),
  status registration_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger registrations_touch before update on registrations
  for each row execute function public.touch_updated_at();

-- One active registration per team and per person per tournament.
create unique index one_active_team_registration on registrations (tournament_id, team_id)
  where team_id is not null and status in ('pending', 'confirmed');
create unique index one_active_person_registration on registrations (tournament_id, registered_by)
  where status in ('pending', 'confirmed');

create table registration_players (
  registration_id uuid not null references registrations (id) on delete cascade,
  tournament_id uuid not null references tournaments (id) on delete cascade,
  user_id uuid not null references profiles (id),
  ff_uid text not null check (ff_uid ~ '^[0-9]{6,20}$'),
  is_active boolean not null default true,
  primary key (registration_id, user_id)
);
-- The same Free Fire UID cannot be active in two registrations for one tournament.
create unique index one_active_uid_per_tournament on registration_players (tournament_id, ff_uid)
  where is_active;

-- ---------- matches and results ----------
create table matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references tournaments (id) on delete cascade,
  round_number integer not null check (round_number > 0),
  match_number integer not null check (match_number > 0),
  scheduled_at timestamptz,
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  unique (tournament_id, round_number, match_number)
);

create table match_results (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references matches (id) on delete cascade,
  registration_id uuid not null references registrations (id) on delete cascade,
  placement integer not null check (placement > 0),
  kills integer not null check (kills between 0 and 99),
  placement_points integer not null check (placement_points >= 0),
  kill_points integer not null check (kill_points >= 0),
  total_points integer not null check (total_points >= 0),
  recorded_by uuid not null references profiles (id),
  created_at timestamptz not null default now(),
  unique (match_id, registration_id),
  unique (match_id, placement)
);

-- Per-player kills inside a team entry (needed for individual leaderboards).
create table match_player_stats (
  match_result_id uuid not null references match_results (id) on delete cascade,
  user_id uuid not null references profiles (id),
  kills integer not null default 0 check (kills between 0 and 99),
  primary key (match_result_id, user_id)
);

-- ---------- room credentials (server-only) ----------
create table room_credentials (
  match_id uuid primary key references matches (id) on delete cascade,
  room_id text not null,
  room_password_ciphertext text not null,
  reveal_at timestamptz not null,
  expires_at timestamptz not null,
  updated_by uuid references profiles (id),
  updated_at timestamptz not null default now(),
  check (expires_at > reveal_at)
);

-- ---------- audit log (append-only) ----------
create table admin_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references profiles (id),
  action text not null,
  entity_type text not null,
  entity_id text not null,
  reason text,
  before_state jsonb,
  after_state jsonb,
  created_at timestamptz not null default now()
);
revoke update, delete, truncate on admin_logs from anon, authenticated;

-- ---------- notifications ----------
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  kind text not null,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on notifications (user_id, created_at desc);

-- ---------- row level security ----------
alter table profiles enable row level security;
alter table teams enable row level security;
alter table team_members enable row level security;
alter table tournaments enable row level security;
alter table scoring_rules enable row level security;
alter table registrations enable row level security;
alter table registration_players enable row level security;
alter table matches enable row level security;
alter table match_results enable row level security;
alter table match_player_stats enable row level security;
alter table room_credentials enable row level security;  -- no client policies: service role only
alter table admin_logs enable row level security;
alter table notifications enable row level security;

-- profiles
create policy profiles_self_select on profiles for select to authenticated using (id = auth.uid());
create policy profiles_staff_select on profiles for select to authenticated using (public.is_staff());
create policy profiles_self_update on profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- teams
create policy teams_public_select on teams for select to anon, authenticated using (true);
create policy teams_create_own on teams for insert to authenticated with check (created_by = auth.uid());
create policy teams_leader_update on teams for update to authenticated
  using (public.is_team_leader(id)) with check (public.is_team_leader(id));

-- team_members: roster is visible to members and staff. Only leaders add or remove others.
create policy team_members_member_select on team_members for select to authenticated
  using (public.is_team_member(team_id) or user_id = auth.uid() or public.is_staff());
create policy team_members_leader_insert on team_members for insert to authenticated
  with check (public.is_team_leader(team_id));
create policy team_members_leader_delete on team_members for delete to authenticated
  using (public.is_team_leader(team_id) or user_id = auth.uid());

-- tournaments: public sees published tournaments; staff sees drafts; admins write
create policy tournaments_public_select on tournaments for select to anon, authenticated
  using (status <> 'draft' or public.is_staff());
create policy tournaments_admin_write on tournaments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy scoring_rules_public_select on scoring_rules for select to anon, authenticated using (true);
create policy scoring_rules_admin_write on scoring_rules for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- registrations: players see their own; staff sees all; creation only while registration is open
create policy registrations_own_select on registrations for select to authenticated
  using (registered_by = auth.uid() or public.is_staff());
create policy registrations_open_insert on registrations for insert to authenticated
  with check (
    registered_by = auth.uid()
    and status = 'pending'
    and exists (
      select 1 from tournaments t
      where t.id = tournament_id and t.status = 'registration_open'
    )
  );
create policy registrations_staff_update on registrations for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy registration_players_select on registration_players for select to authenticated
  using (user_id = auth.uid() or public.is_staff());
create policy registration_players_staff_write on registration_players for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- matches and results: public once the tournament is out of draft
create policy matches_public_select on matches for select to anon, authenticated
  using (exists (select 1 from tournaments t where t.id = tournament_id and (t.status <> 'draft' or public.is_staff())));
create policy matches_admin_write on matches for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy match_results_public_select on match_results for select to anon, authenticated using (true);
create policy match_results_admin_write on match_results for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy match_player_stats_public_select on match_player_stats for select to anon, authenticated using (true);
create policy match_player_stats_admin_write on match_player_stats for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- admin_logs: admins read; writes go through the service role only
create policy admin_logs_admin_select on admin_logs for select to authenticated using (public.is_admin());

-- notifications: owner reads and marks read
create policy notifications_own_select on notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_own_update on notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant update (read_at) on notifications to authenticated;
