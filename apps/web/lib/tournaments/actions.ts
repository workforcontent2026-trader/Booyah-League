'use server';

import { redirect } from 'next/navigation';
import {
  canTransition,
  TOURNAMENT_STATUSES,
  tournamentSchema,
  validateScoringRules,
  DEFAULT_TIEBREAK,
  type TournamentStatus,
  type TiebreakKey,
} from '@booyah/shared';
import { errorUrl } from '@/lib/config';
import { istLocalToIso } from '@/lib/format';
import { requireAdmin } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';

type Supabase = ReturnType<typeof createClient>;

function fieldsFrom(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  formData.forEach((value, key) => {
    if (typeof value === 'string') out[key] = value;
  });
  return out;
}

function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${base || 'tournament'}-${Math.random().toString(36).slice(2, 6)}`;
}

type Parsed =
  | { ok: false; error: string }
  | { ok: true; values: ReturnType<typeof normalize>; rules: { placementPoints: number[]; killPoints: number; tiebreak: TiebreakKey[] } };

function normalize(v: ReturnType<typeof tournamentSchema.parse>) {
  return {
    ...v,
    registrationDeadline: istLocalToIso(v.registrationDeadline),
    startsAt: istLocalToIso(v.startsAt),
  };
}

function parseTournament(formData: FormData): Parsed {
  const raw = fieldsFrom(formData);
  raw.registrationDeadline = `${raw.registrationDeadlineDate ?? ''}T${raw.registrationDeadlineTime ?? ''}`;
  raw.startsAt = `${raw.startsDate ?? ''}T${raw.startsTime ?? ''}`;
  const parsed = tournamentSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Check the form.' };

  const values = normalize(parsed.data);
  const oneHourAgo = Date.now() - 60 * 60 * 1000;
  if (new Date(values.registrationDeadline).getTime() < oneHourAgo) {
    return { ok: false, error: 'Registration deadline is in the past. Choose a date and time from today onward.' };
  }
  if (new Date(values.registrationDeadline) > new Date(values.startsAt)) {
    return { ok: false, error: 'Registration must close before the tournament starts.' };
  }
  const rules = {
    placementPoints: parsed.data.placementPoints,
    killPoints: parsed.data.killPoints,
    tiebreak: [...DEFAULT_TIEBREAK],
  };
  const ruleErrors = validateScoringRules(rules);
  if (ruleErrors.length > 0) return { ok: false, error: ruleErrors[0] ?? 'Invalid scoring rules.' };
  return { ok: true, values, rules };
}

async function logChange(
  supabase: Supabase,
  action: string,
  tournamentId: string,
  before: unknown,
  after: unknown,
  reason?: string,
) {
  await supabase.rpc('admin_write_log', {
    p_action: action,
    p_entity_type: 'tournament',
    p_entity_id: tournamentId,
    p_reason: reason ?? null,
    p_before: before ?? null,
    p_after: after ?? null,
  });
}

export async function createTournament(formData: FormData) {
  const admin = await requireAdmin();
  const result = parseTournament(formData);
  if (!result.ok) redirect(errorUrl('/admin/tournaments/new', result.error));
  const v = result.values;

  const supabase = createClient();
  const { data, error } = await supabase
    .from('tournaments')
    .insert({
      slug: slugify(v.title),
      title: v.title,
      description: v.description ?? null,
      banner_url: v.bannerUrl ?? null,
      game_version: v.gameVersion,
      game_mode: v.gameMode,
      format: v.format,
      map_name: v.mapName ?? null,
      max_entrants: v.maxEntrants,
      min_age: v.minAge,
      registration_deadline: v.registrationDeadline,
      starts_at: v.startsAt,
      rules_md: v.rulesMd ?? null,
      status: 'draft',
      organizer_id: admin.id,
    })
    .select('id')
    .single();
  if (error || !data) redirect(errorUrl('/admin/tournaments/new', error?.message ?? 'Could not create the tournament.'));

  const id = data.id as string;
  const { error: rulesError } = await supabase.from('scoring_rules').insert({
    tournament_id: id,
    placement_points: result.rules.placementPoints,
    kill_points: result.rules.killPoints,
    tiebreak: result.rules.tiebreak,
  });
  if (rulesError) {
    await supabase.from('tournaments').delete().eq('id', id);
    redirect(errorUrl('/admin/tournaments/new', 'Could not save the scoring rules. Nothing was created.'));
  }

  await logChange(supabase, 'tournament.create', id, null, { title: v.title, status: 'draft' });
  redirect(`/admin/tournaments/${id}?message=${encodeURIComponent('Tournament created as a draft.')}`);
}

export async function updateTournament(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const result = parseTournament(formData);
  if (!result.ok) redirect(errorUrl(`/admin/tournaments/${id}`, result.error));
  const v = result.values;

  const supabase = createClient();
  const { data: current } = await supabase.from('tournaments').select('*').eq('id', id).maybeSingle();
  if (!current) redirect(errorUrl('/admin/tournaments', 'Tournament not found.'));

  if (current.status === 'live' || current.status === 'completed') {
    redirect(errorUrl(`/admin/tournaments/${id}`, 'Scoring cannot change once the tournament is live or completed.'));
  }

  const { error } = await supabase
    .from('tournaments')
    .update({
      title: v.title,
      description: v.description ?? null,
      banner_url: v.bannerUrl ?? null,
      game_version: v.gameVersion,
      game_mode: v.gameMode,
      format: v.format,
      map_name: v.mapName ?? null,
      max_entrants: v.maxEntrants,
      min_age: v.minAge,
      registration_deadline: v.registrationDeadline,
      starts_at: v.startsAt,
      rules_md: v.rulesMd ?? null,
    })
    .eq('id', id);
  if (error) redirect(errorUrl(`/admin/tournaments/${id}`, error.message));

  const { error: rulesError } = await supabase.from('scoring_rules').upsert(
    {
      tournament_id: id,
      placement_points: result.rules.placementPoints,
      kill_points: result.rules.killPoints,
      tiebreak: result.rules.tiebreak,
    },
    { onConflict: 'tournament_id' },
  );
  if (rulesError) redirect(errorUrl(`/admin/tournaments/${id}`, 'Details saved, but scoring rules could not be saved.'));

  await logChange(supabase, 'tournament.update', id, { title: current.title, max_entrants: current.max_entrants }, {
    title: v.title,
    max_entrants: v.maxEntrants,
  });
  redirect(`/admin/tournaments/${id}?message=${encodeURIComponent('Changes saved.')}`);
}

export async function changeTournamentStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const to = String(formData.get('to') ?? '') as TournamentStatus;
  if (!(TOURNAMENT_STATUSES as readonly string[]).includes(to)) {
    redirect(errorUrl(`/admin/tournaments/${id}`, 'Unknown status.'));
  }

  const supabase = createClient();
  const { data: current } = await supabase.from('tournaments').select('status').eq('id', id).maybeSingle();
  if (!current) redirect(errorUrl('/admin/tournaments', 'Tournament not found.'));

  const from = current.status as TournamentStatus;
  if (!canTransition(from, to)) {
    redirect(errorUrl(`/admin/tournaments/${id}`, `Cannot move from ${from} to ${to}.`));
  }

  const { error } = await supabase.from('tournaments').update({ status: to }).eq('id', id);
  if (error) redirect(errorUrl(`/admin/tournaments/${id}`, error.message));

  await logChange(supabase, 'tournament.status', id, { status: from }, { status: to });
  redirect(`/admin/tournaments/${id}?message=${encodeURIComponent(`Status changed to ${to}.`)}`);
}
