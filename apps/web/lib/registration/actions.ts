'use server';

import { redirect } from 'next/navigation';
import { requireProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';

function text(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === 'string' ? v.trim() : '';
}

/** Turns database errors into messages players can act on. */
function friendly(error: { code?: string; message: string }): string {
  if (error.code === '23505') {
    if (error.message.includes('one_active_uid_per_tournament')) {
      return 'A Free Fire UID in this registration is already registered for this tournament.';
    }
    if (error.message.includes('one_active_team_registration')) {
      return 'This team is already registered for this tournament.';
    }
    if (error.message.includes('one_active_person_registration')) {
      return 'You are already registered for this tournament.';
    }
    return 'This registration conflicts with an existing one.';
  }
  return error.message;
}

async function tournamentIdFor(slug: string) {
  const supabase = createClient();
  const { data } = await supabase.from('tournaments').select('id').eq('slug', slug).maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

export async function registerSolo(formData: FormData) {
  await requireProfile();
  const slug = text(formData, 'slug');
  const tournamentId = await tournamentIdFor(slug);
  if (!tournamentId) redirect('/tournaments');

  const supabase = createClient();
  const { error } = await supabase.rpc('register_for_tournament', { p_tournament: tournamentId });
  if (error) redirect(`/tournaments/${slug}?error=${encodeURIComponent(friendly(error))}`);
  redirect(`/my-tournaments?message=${encodeURIComponent('You are registered. Watch for room details closer to the start.')}`);
}

export async function registerTeam(formData: FormData) {
  await requireProfile();
  const slug = text(formData, 'slug');
  const teamId = text(formData, 'teamId');
  const players = formData.getAll('players').map(String);
  const tournamentId = await tournamentIdFor(slug);
  if (!tournamentId) redirect('/tournaments');

  const supabase = createClient();
  const { error } = await supabase.rpc('register_for_tournament', {
    p_tournament: tournamentId,
    p_team: teamId,
    p_user_ids: players,
  });
  if (error) {
    redirect(`/tournaments/${slug}/register?team=${encodeURIComponent(teamId)}&error=${encodeURIComponent(friendly(error))}`);
  }
  redirect(`/my-tournaments?message=${encodeURIComponent('Your team is registered.')}`);
}

export async function cancelRegistration(formData: FormData) {
  await requireProfile();
  const id = text(formData, 'registrationId');
  const slug = text(formData, 'slug');
  const supabase = createClient();
  const { error } = await supabase.rpc('cancel_registration', { p_registration: id });
  const back = slug ? `/tournaments/${slug}` : '/my-tournaments';
  if (error) redirect(`${back}?error=${encodeURIComponent(friendly(error))}`);
  redirect(`/my-tournaments?message=${encodeURIComponent('Registration cancelled.')}`);
}
