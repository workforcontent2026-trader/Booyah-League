'use server';

import { redirect } from 'next/navigation';
import { requireProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';

function text(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === 'string' ? v.trim() : '';
}

function friendly(error: { code?: string; message: string }): string {
  if (error.code === '23505') {
    if (error.message.includes('teams_name_lower_idx')) return 'A team with that name already exists.';
    if (error.message.includes('one_pending_invite')) return 'That player already has a pending invitation.';
    return 'That conflicts with an existing record.';
  }
  return error.message;
}

export async function createTeam(formData: FormData) {
  await requireProfile();
  const name = text(formData, 'name');
  const logoUrl = text(formData, 'logoUrl');
  const supabase = createClient();
  const { data, error } = await supabase.rpc('create_team', { p_name: name, p_logo_url: logoUrl || null });
  if (error) redirect(`/teams?error=${encodeURIComponent(friendly(error))}`);
  redirect(`/teams/${data}?message=${encodeURIComponent('Team created. Invite your squad from here.')}`);
}

export async function inviteToTeam(formData: FormData) {
  await requireProfile();
  const teamId = text(formData, 'teamId');
  const username = text(formData, 'username');
  const supabase = createClient();
  const { error } = await supabase.rpc('invite_to_team', { p_team: teamId, p_username: username });
  if (error) redirect(`/teams/${teamId}?error=${encodeURIComponent(friendly(error))}`);
  redirect(`/teams/${teamId}?message=${encodeURIComponent(`Invitation sent to ${username}.`)}`);
}

export async function respondToInvitation(formData: FormData) {
  await requireProfile();
  const id = text(formData, 'invitationId');
  const accept = text(formData, 'decision') === 'accept';
  const supabase = createClient();
  const { error } = await supabase.rpc('respond_to_invitation', { p_invitation: id, p_accept: accept });
  if (error) redirect(`/teams?error=${encodeURIComponent(friendly(error))}`);
  redirect(`/teams?message=${encodeURIComponent(accept ? 'You joined the team.' : 'Invitation declined.')}`);
}

export async function removeMember(formData: FormData) {
  await requireProfile();
  const teamId = text(formData, 'teamId');
  const userId = text(formData, 'userId');
  const supabase = createClient();
  const { error } = await supabase.rpc('remove_team_member', { p_team: teamId, p_user: userId });
  if (error) redirect(`/teams/${teamId}?error=${encodeURIComponent(friendly(error))}`);
  redirect(`/teams/${teamId}?message=${encodeURIComponent('Player removed.')}`);
}

export async function leaveTeam(formData: FormData) {
  const profile = await requireProfile();
  const teamId = text(formData, 'teamId');
  const supabase = createClient();
  const { error } = await supabase.rpc('remove_team_member', { p_team: teamId, p_user: profile.id });
  if (error) redirect(`/teams/${teamId}?error=${encodeURIComponent(friendly(error))}`);
  redirect(`/teams?message=${encodeURIComponent('You left the team.')}`);
}
