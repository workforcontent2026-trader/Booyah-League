import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { param, type SearchParams } from '@/lib/params';

const SCOPES = {
  all: { label: 'All time', days: null },
  monthly: { label: 'Last 30 days', days: 30 },
  weekly: { label: 'Last 7 days', days: 7 },
} as const;

type Scope = keyof typeof SCOPES;

function href(scope: string, type: string) {
  return `/leaderboard?scope=${scope}&type=${type}`;
}

function Chip({ active, href: h, children }: { active: boolean; href: string; children: React.ReactNode }) {
  return (
    <Link
      href={h}
      className={`rounded-full border px-4 py-1.5 text-sm transition ${
        active ? 'border-brand-orange bg-brand-orange font-semibold text-background' : 'border-border text-muted hover:text-text'
      }`}
    >
      {children}
    </Link>
  );
}

export default async function LeaderboardPage({ searchParams }: { searchParams: SearchParams }) {
  const requested = param(searchParams, 'scope') ?? 'all';
  const scope: Scope = requested in SCOPES ? (requested as Scope) : 'all';
  const type = param(searchParams, 'type') === 'teams' ? 'teams' : 'players';
  const days = SCOPES[scope].days;
  const since = days ? new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString() : null;

  const supabase = createClient();
  const { data } =
    type === 'teams'
      ? await supabase.rpc('team_leaderboard', { p_since: since })
      : await supabase.rpc('player_kill_leaderboard', { p_since: since });

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-6 py-12">
      <div>
        <p className="font-display text-xs tracking-[0.3em] text-muted">RANKINGS</p>
        <h1 className="font-display text-4xl font-black uppercase">Leaderboard</h1>
        <p className="mt-2 text-muted">Built from published, verified match results only.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(Object.keys(SCOPES) as Scope[]).map((s) => (
          <Chip key={s} active={scope === s} href={href(s, type)}>{SCOPES[s].label}</Chip>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Chip active={type === 'players'} href={href(scope, 'players')}>Players (kills)</Chip>
        <Chip active={type === 'teams'} href={href(scope, 'teams')}>Teams (points)</Chip>
      </div>

      {type === 'players' ? (
        <Table
          headers={['#', 'Player', 'Matches', 'Kills']}
          rows={((data ?? []) as { username: string; matches_played: number; total_kills: number }[]).map((r, i) => [
            i + 1, r.username, r.matches_played, r.total_kills,
          ])}
          empty="No player results in this period yet."
        />
      ) : (
        <Table
          headers={['#', 'Team', 'Matches', 'Wins', 'Kills', 'Points']}
          rows={((data ?? []) as { team_name: string; matches_played: number; wins: number; total_kills: number; total_points: number }[]).map((r, i) => [
            i + 1, r.team_name, r.matches_played, r.wins, r.total_kills, r.total_points,
          ])}
          empty="No team results in this period yet."
        />
      )}

      <p className="text-xs text-muted">
        Player rankings count kills. Team rankings use placement points plus kills from each tournament&apos;s scoring rules.
      </p>
    </main>
  );
}

function Table({ headers, rows, empty }: { headers: string[]; rows: (string | number)[][]; empty: string }) {
  if (rows.length === 0) return <div className="glass p-8 text-center text-muted">{empty}</div>;
  return (
    <section className="glass overflow-x-auto p-6">
      <table className="w-full text-left text-sm">
        <thead className="text-muted">
          <tr>{headers.map((h, i) => <th key={h} className={`py-2 pr-4 ${i > 1 ? 'text-right' : ''}`}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, idx) => (
            <tr key={idx} className="border-t border-border">
              {r.map((c, i) => (
                <td key={i} className={`py-3 pr-4 ${i > 1 ? 'text-right' : ''} ${i === r.length - 1 ? 'font-bold text-brand-orange' : ''}`}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
