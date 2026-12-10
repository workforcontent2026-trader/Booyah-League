import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TournamentForm } from '@/components/TournamentForm';
import { StatusForm } from '@/components/StatusForm';
import { requireAdmin } from '@/lib/auth/session';
import { isoToIstLocal } from '@/lib/format';
import { updateTournament } from '@/lib/tournaments/actions';
import { createClient } from '@/lib/supabase/server';
import { param, type SearchParams } from '@/lib/params';
import type { TournamentStatus } from '@booyah/shared';

export default async function ManageTournamentPage({ params, searchParams }: { params: { id: string }; searchParams: SearchParams }) {
  await requireAdmin();
  const supabase = createClient();
  const { data: t } = await supabase.from('tournaments').select('*').eq('id', params.id).maybeSingle();
  if (!t) notFound();
  const { data: rules } = await supabase.from('scoring_rules').select('*').eq('tournament_id', t.id).maybeSingle();
  const { data: count } = await supabase.rpc('tournament_entry_count', { p_tournament: t.id });

  const message = param(searchParams, 'message');
  const error = param(searchParams, 'error');
  const locked = t.status === 'live' || t.status === 'completed';

  return (
    <main className="mx-auto max-w-3xl space-y-8 px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/admin/tournaments" className="text-sm text-muted hover:text-text">← All tournaments</Link>
          <h1 className="mt-2 font-display text-3xl font-black uppercase">{t.title}</h1>
          <p className="text-sm text-muted">Status: {t.status.replace(/_/g, ' ')} · {count ?? 0} registered</p>
        </div>
        <Link href={`/tournaments/${t.slug}`} className="btn-secondary" target="_blank">View public page</Link>
        <Link href={`/admin/tournaments/${t.id}/matches`} className="btn-primary">Matches and results</Link>
      </div>

      {message && <p role="status" className="rounded-button border border-status-freeEntry/40 bg-status-freeEntry/10 px-4 py-3 text-sm">{message}</p>}
      {error && <p role="alert" className="rounded-button border border-status-live/50 bg-status-live/10 px-4 py-3 text-sm">{error}</p>}

      <StatusForm id={t.id} current={t.status as TournamentStatus} />

      {locked && <p className="text-sm text-muted">Scoring is locked because this tournament is {t.status}.</p>}

      <TournamentForm
        id={t.id}
        action={updateTournament}
        submitLabel="Save changes"
        values={{
          ...t,
          registration_deadline: isoToIstLocal(t.registration_deadline),
          starts_at: isoToIstLocal(t.starts_at),
          placement_points: rules?.placement_points ?? undefined,
          kill_points: rules?.kill_points ?? undefined,
        }}
      />
    </main>
  );
}
