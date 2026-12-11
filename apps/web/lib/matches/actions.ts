'use server';

import { redirect } from 'next/navigation';
import { scoreMatch, validateMatchEntries, ScoringError, type MatchEntry, type TiebreakKey } from '@booyah/shared';
import { requireAdmin, requireProfile } from '@/lib/auth/session';
import { errorUrl } from '@/lib/config';
import { istLocalToIso } from '@/lib/format';
import { encryptSecret } from '@/lib/security/room-crypto';
import { createClient } from '@/lib/supabase/server';
import { pushToTargets } from '@/lib/push/send';

function str(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === 'string' ? v.trim() : '';
}

function friendly(error: { code?: string; message: string }): string {
  if (error.code === '23505') return 'That conflicts with an existing record, such as a duplicate match number or placement.';
  return error.message;
}

export async function createMatch(formData: FormData) {
  const admin = await requireAdmin();
  const tournamentId = str(formData, 'tournamentId');
  const base = `/admin/tournaments/${tournamentId}/matches`;
  const round = Number(str(formData, 'roundNumber'));
  const number = Number(str(formData, 'matchNumber'));
  const scheduled = str(formData, 'scheduledAt');

  if (!Number.isInteger(round) || round < 1 || !Number.isInteger(number) || number < 1) {
    redirect(errorUrl(base, 'Round and match numbers must be positive whole numbers.'));
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from('matches')
    .insert({
      tournament_id: tournamentId,
      round_number: round,
      match_number: number,
      scheduled_at: scheduled ? istLocalToIso(scheduled) : null,
    })
    .select('id')
    .single();
  if (error || !data) redirect(errorUrl(base, error ? friendly(error) : 'Could not add the match.'));

  await supabase.rpc('admin_write_log', {
    p_action: 'match.create',
    p_entity_type: 'match',
    p_entity_id: data.id,
    p_reason: null,
    p_before: null,
    p_after: { round_number: round, match_number: number },
  });
  void admin;
  redirect(`${base}?message=${encodeURIComponent('Match added.')}`);
}

export async function setRoomCredentials(formData: FormData) {
  await requireAdmin();
  const matchId = str(formData, 'matchId');
  const tournamentId = str(formData, 'tournamentId');
  const base = `/admin/tournaments/${tournamentId}/matches`;
  const roomId = str(formData, 'roomId');
  const password = str(formData, 'roomPassword');
  const revealAt = str(formData, 'revealAt');
  const expiresAt = str(formData, 'expiresAt');

  if (!/^[A-Za-z0-9_-]{3,30}$/.test(roomId)) redirect(errorUrl(base, 'Room ID must be 3 to 30 letters, numbers, dashes or underscores.'));
  if (password.length < 3 || password.length > 30) redirect(errorUrl(base, 'Room password must be 3 to 30 characters.'));
  if (!revealAt || !expiresAt) redirect(errorUrl(base, 'Set when the room opens and when it closes.'));

  const reveal = istLocalToIso(revealAt);
  const expires = istLocalToIso(expiresAt);
  if (new Date(expires) <= new Date(reveal)) redirect(errorUrl(base, 'The room must close after it opens.'));

  let ciphertext: string;
  try {
    ciphertext = encryptSecret(password);
  } catch {
    redirect(errorUrl(base, 'Server configuration is missing the room encryption key. Contact the site administrator.'));
  }

  const supabase = createClient();
  const { error } = await supabase.rpc('set_room_credentials', {
    p_match: matchId,
    p_room_id: roomId,
    p_ciphertext: ciphertext,
    p_reveal_at: reveal,
    p_expires_at: expires,
  });
  if (error) redirect(errorUrl(base, friendly(error)));
  await pushToTargets({ tournamentId }, { title: 'Room details posted', body: 'Open your match page to see the room during the listed window.', url: '/notifications' });
  redirect(`${base}?message=${encodeURIComponent('Room details saved. Confirmed players were notified.')}`);
}

export async function recordResults(formData: FormData) {
  await requireAdmin();
  const tournamentId = str(formData, 'tournamentId');
  const matchId = str(formData, 'matchId');
  const reason = str(formData, 'reason');
  const base = `/admin/tournaments/${tournamentId}/matches/${matchId}`;

  const supabase = createClient();
  const { data: regs, error: regError } = await supabase
    .from('registrations')
    .select('id, registration_players(user_id, is_active)')
    .eq('tournament_id', tournamentId)
    .eq('status', 'confirmed');
  if (regError) redirect(errorUrl(base, regError.message));

  type RegRow = { id: string; registration_players: { user_id: string; is_active: boolean }[] };
  const entries: (MatchEntry & { players: { user_id: string; kills: number }[] })[] = [];

  for (const reg of (regs ?? []) as RegRow[]) {
    const placeRaw = str(formData, `place_${reg.id}`);
    if (!placeRaw) redirect(errorUrl(base, 'Enter a placement for every confirmed entrant.'));

    const kills = Number(str(formData, `kills_${reg.id}`) || '0');
    const members = reg.registration_players.filter((p) => p.is_active);
    const memberKills = members.map((p) => {
      const raw = str(formData, `pk_${reg.id}_${p.user_id}`);
      return raw === '' ? null : { user_id: p.user_id, kills: Number(raw) };
    });
    const players = members.length > 1 && memberKills.every((x) => x !== null)
      ? (memberKills as { user_id: string; kills: number }[])
      : [];

    entries.push({ entrantId: reg.id, placement: Number(placeRaw), kills, players });
  }

  if (entries.length === 0) redirect(errorUrl(base, 'No confirmed entrants to record results for.'));

  const errors = validateMatchEntries(entries);
  if (errors.length > 0) redirect(errorUrl(base, errors[0] ?? 'Check the results.'));

  for (const e of entries) {
    if (e.players.length > 0 && e.players.reduce((s, p) => s + p.kills, 0) !== e.kills) {
      redirect(errorUrl(base, 'Player kills must add up to the squad total.'));
    }
  }

  const { data: rules } = await supabase
    .from('scoring_rules')
    .select('placement_points, kill_points, tiebreak')
    .eq('tournament_id', tournamentId)
    .maybeSingle();
  if (!rules) redirect(errorUrl(base, 'This tournament has no scoring rules.'));
  try {
    scoreMatch(entries, {
      placementPoints: rules.placement_points as number[],
      killPoints: rules.kill_points as number,
      tiebreak: rules.tiebreak as TiebreakKey[],
    });
  } catch (err) {
    redirect(errorUrl(base, err instanceof ScoringError ? err.message : 'Scoring rules are invalid.'));
  }

  const { error } = await supabase.rpc('record_match_results', {
    p_match: matchId,
    p_entries: entries.map((e) => ({
      registration_id: e.entrantId,
      placement: e.placement,
      kills: e.kills,
      players: e.players,
    })),
    p_reason: reason,
  });
  if (error) redirect(errorUrl(base, friendly(error)));

  await pushToTargets({ tournamentId }, { title: 'Results published', body: 'Check the standings for your tournament.', url: '/notifications' });
  redirect(`/admin/tournaments/${tournamentId}/matches?message=${encodeURIComponent('Results saved and logged.')}`);
}

export async function createDispute(formData: FormData) {
  const profile = await requireProfile();
  const matchId = str(formData, 'matchId');
  const reason = str(formData, 'reason');
  const evidence = str(formData, 'evidenceUrl');
  const base = `/disputes/new?match=${matchId}`;

  if (reason.length < 10 || reason.length > 1000) {
    redirect(`${base}&error=${encodeURIComponent('Describe the issue in 10 to 1000 characters.')}`);
  }
  if (evidence && !/^https:\/\/\S+$/.test(evidence)) {
    redirect(`${base}&error=${encodeURIComponent('Evidence must be a full https:// link.')}`);
  }

  const supabase = createClient();
  const { data: m } = await supabase.from('matches').select('id, tournament_id, status').eq('id', matchId).maybeSingle();
  if (!m || m.status !== 'completed') {
    redirect(`${base}&error=${encodeURIComponent('Disputes open once results are published.')}`);
  }

  const { data: rp } = await supabase
    .from('registration_players')
    .select('registration_id')
    .eq('tournament_id', m.tournament_id)
    .eq('user_id', profile.id)
    .eq('is_active', true)
    .maybeSingle();
  if (!rp) redirect(`${base}&error=${encodeURIComponent('Only players in this tournament can file a dispute.')}`);

  const { error } = await supabase.from('disputes').insert({
    match_id: matchId,
    registration_id: rp.registration_id,
    reporter_id: profile.id,
    reason,
    evidence_url: evidence || null,
  });
  if (error) redirect(`${base}&error=${encodeURIComponent(error.message)}`);
  redirect(`/matches/${matchId}?message=${encodeURIComponent('Dispute submitted. An admin will review it.')}`);
}

export async function resolveDispute(formData: FormData) {
  const admin = await requireAdmin();
  const id = str(formData, 'disputeId');
  const decision = str(formData, 'decision');
  const resolution = str(formData, 'resolution');

  if (decision !== 'resolved' && decision !== 'rejected') redirect(errorUrl('/admin/disputes', 'Choose a decision.'));
  if (resolution.length < 5) redirect(errorUrl('/admin/disputes', 'Write a short resolution note.'));

  const supabase = createClient();
  const { data: before } = await supabase.from('disputes').select('status').eq('id', id).maybeSingle();
  if (!before) redirect(errorUrl('/admin/disputes', 'Dispute not found.'));

  const { error } = await supabase
    .from('disputes')
    .update({
      status: decision,
      resolution,
      resolved_by: admin.id,
      resolved_at: new Date().toISOString(),
    })
    .eq('id', id);
  if (error) redirect(errorUrl('/admin/disputes', error.message));

  await supabase.rpc('admin_write_log', {
    p_action: 'dispute.resolve',
    p_entity_type: 'dispute',
    p_entity_id: id,
    p_reason: resolution,
    p_before: { status: before.status },
    p_after: { status: decision },
  });
  redirect(`/admin/disputes?message=${encodeURIComponent('Dispute updated and logged.')}`);
}
