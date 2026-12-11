-- Web push notifications. Run after 0007_phone_required.sql.

create table push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth_key text not null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index push_subscriptions_user_idx on push_subscriptions (user_id);

alter table push_subscriptions enable row level security;
revoke all on push_subscriptions from anon, authenticated;
grant select, delete on push_subscriptions to authenticated;
create policy push_own_select on push_subscriptions for select to authenticated using (user_id = auth.uid());
create policy push_own_delete on push_subscriptions for delete to authenticated using (user_id = auth.uid());

create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in to turn on notifications' using errcode = '42501'; end if;
  insert into push_subscriptions (user_id, endpoint, p256dh, auth_key)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set
    user_id = excluded.user_id,
    p256dh = excluded.p256dh,
    auth_key = excluded.auth_key,
    last_seen_at = now();
end $$;

create or replace function public.remove_push_subscription(p_endpoint text)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from push_subscriptions
  where endpoint = p_endpoint and (user_id = auth.uid() or public.is_staff());
end $$;

-- Staff only. Returns the devices that should receive a message for a tournament, a registration, or everyone.
create or replace function public.push_targets(
  p_tournament uuid default null,
  p_registration uuid default null,
  p_everyone boolean default false
) returns table (endpoint text, p256dh text, auth_key text)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Staff only' using errcode = '42501'; end if;
  return query
    select s.endpoint, s.p256dh, s.auth_key
    from push_subscriptions s
    where p_everyone
       or s.user_id in (
            select rp.user_id
            from registration_players rp
            join registrations r on r.id = rp.registration_id
            where rp.is_active
              and r.status = 'confirmed'
              and (
                (p_tournament is not null and rp.tournament_id = p_tournament)
                or (p_registration is not null and rp.registration_id = p_registration)
              )
          )
       or (p_registration is not null and s.user_id in (
            select r2.registered_by from registrations r2 where r2.id = p_registration
          ));
end $$;

revoke execute on function public.save_push_subscription(text, text, text) from public;
revoke execute on function public.remove_push_subscription(text) from public;
revoke execute on function public.push_targets(uuid, uuid, boolean) from public;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;
grant execute on function public.remove_push_subscription(text) to authenticated;
grant execute on function public.push_targets(uuid, uuid, boolean) to authenticated;