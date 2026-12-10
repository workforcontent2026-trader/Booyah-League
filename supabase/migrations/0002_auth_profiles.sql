-- Phase 2: profile creation on sign-up, locked-down column privileges, and insert policy.
-- Run after 0001_core_schema.sql.

-- 1) Lock table privileges. Row Level Security still limits which rows each user can see.
--    Players can set only the columns below, never role or account_status.
revoke all on profiles from anon, authenticated;
grant select on profiles to authenticated;
grant insert (id, username, full_name, avatar_url, phone, country, state, date_of_birth, preferred_game, ff_ign, ff_uid)
  on profiles to authenticated;
grant update (username, full_name, avatar_url, phone, state, preferred_game, ff_ign, ff_uid)
  on profiles to authenticated;

-- 2) Players may create only their own profile, as a player, in an active state.
create policy profiles_self_insert on profiles for insert to authenticated
  with check (id = auth.uid() and role = 'player' and account_status = 'active');

-- 3) Create a profile automatically for email sign-ups that include a username in their metadata.
--    Google sign-ups have no username metadata, so they complete the onboarding form instead.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.raw_user_meta_data->>'username' is null then
    return new;
  end if;
  insert into public.profiles (id, username, full_name, date_of_birth, country)
  values (
    new.id,
    new.raw_user_meta_data->>'username',
    new.raw_user_meta_data->>'full_name',
    (new.raw_user_meta_data->>'date_of_birth')::date,
    coalesce(new.raw_user_meta_data->>'country', 'IN')
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
