import Link from 'next/link';
import { GAME_LABELS, MODE_LABELS } from '@booyah/shared';
import { TournamentCard, type TournamentSummary } from '@/components/TournamentCard';
import { EmptyState, PageHeader } from '@/components/ui';
import { createClient } from '@/lib/supabase/server';
import { param, type SearchParams } from '@/lib/params';

const STATUS_GROUPS: Record<string, string[]> = {
  upcoming: ['published', 'registration_open', 'registration_closed'],
  live: ['live'],
  completed: ['completed'],
};

function filterHref(current: SearchParams, change: Record<string, string | undefined>): string {
  const merged: Record<string, string> = {};
  for (const key of ['game', 'mode', 'status']) {
    const value = key in change ? change[key] : param(current, key);
    if (value) merged[key] = value;
  }
  const qs = new URLSearchParams(merged).toString();
  return qs ? `/tournaments?${qs}` : '/tournaments';
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`rounded-full border px-4 py-1.5 text-sm transition ${
        active
          ? 'border-brand-orange bg-brand-orange font-semibold text-background'
          : 'border-border text-muted hover:border-brand-orange/60 hover:text-text'
      }`}
    >
      {children}
    </Link>
  );
}

export default async function TournamentsPage({ searchParams }: { searchParams: SearchParams }) {
  const game = param(searchParams, 'game');
  const mode = param(searchParams, 'mode');
  const status = param(searchParams, 'status');

  const supabase = createClient();
  let query = supabase
    .from('tournaments')
    .select('id, slug, title, banner_url, game_version, game_mode, max_entrants, registration_deadline, starts_at, status')
    .not('status', 'in', '(draft,cancelled)')
    .order('starts_at', { ascending: true });

  if (game && Object.keys(GAME_LABELS).includes(game)) query = query.eq('game_version', game);
  if (mode && Object.keys(MODE_LABELS).includes(mode)) query = query.eq('game_mode', mode);
  if (status && STATUS_GROUPS[status]) query = query.in('status', STATUS_GROUPS[status]);

  const { data, error } = await query;
  const tournaments = (data ?? []) as TournamentSummary[];

  return (
    <main className="mx-auto max-w-6xl space-y-10 px-6 py-12">
      <PageHeader
        eyebrow="Compete"
        title="Tournaments"
        description="Free-entry Free Fire and Free Fire MAX competitions. Open a tournament to read its rules, scoring, and schedule before you register."
        actions={<Link href="/getting-started" className="btn-secondary px-4 py-2 text-xs">New here? Start here</Link>}
      />

      <section className="glass space-y-5 p-6">
        <div className="space-y-3">
          <p className="text-xs uppercase tracking-wider text-muted">Status</p>
          <div className="flex flex-wrap gap-2">
            <Chip href={filterHref(searchParams, { status: undefined })} active={!status}>All</Chip>
            <Chip href={filterHref(searchParams, { status: 'upcoming' })} active={status === 'upcoming'}>Upcoming</Chip>
            <Chip href={filterHref(searchParams, { status: 'live' })} active={status === 'live'}>Live</Chip>
            <Chip href={filterHref(searchParams, { status: 'completed' })} active={status === 'completed'}>Completed</Chip>
          </div>
        </div>
        <div className="space-y-3">
          <p className="text-xs uppercase tracking-wider text-muted">Game</p>
          <div className="flex flex-wrap gap-2">
            <Chip href={filterHref(searchParams, { game: undefined })} active={!game}>All games</Chip>
            {Object.entries(GAME_LABELS).map(([v, l]) => (
              <Chip key={v} href={filterHref(searchParams, { game: v })} active={game === v}>{l}</Chip>
            ))}
          </div>
        </div>
        <div className="space-y-3">
          <p className="text-xs uppercase tracking-wider text-muted">Mode</p>
          <div className="flex flex-wrap gap-2">
            <Chip href={filterHref(searchParams, { mode: undefined })} active={!mode}>All modes</Chip>
            {Object.entries(MODE_LABELS).map(([v, l]) => (
              <Chip key={v} href={filterHref(searchParams, { mode: v })} active={mode === v}>{l}</Chip>
            ))}
          </div>
        </div>
      </section>

      <p className="text-sm text-muted">
        {error ? '' : `${tournaments.length} tournament${tournaments.length === 1 ? '' : 's'} found`}
      </p>

      {error ? (
        <EmptyState title="Tournaments could not be loaded" description="Please refresh the page. If the problem continues, contact support." />
      ) : tournaments.length === 0 ? (
        <EmptyState
          title="No tournaments match these filters"
          description="Try clearing a filter, or check back soon. New events are announced here first."
          action={{ href: '/tournaments', label: 'Clear filters' }}
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {tournaments.map((t) => (
            <TournamentCard key={t.id} t={t} />
          ))}
        </div>
      )}
    </main>
  );
}