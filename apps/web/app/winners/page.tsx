import Link from 'next/link';
import { buildStandings, type ScoredEntry, type TiebreakKey } from '@booyah/shared';
import { EmptyState, PageHeader } from '@/components/ui';
import { formatIst } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';

interface TournamentRow {
  id: string;
  title: string;
  slug: string;
  starts_at: string;
}

interface ResultRow {
  registration_id: string;
  display_name: string;
  match_id: string;
  placement: number;
  kills: number;
  placement_points: number;
  kill_points: number;
  total_points: number;
}

interface Podium {
  rank: number;
  name: string;
  points: number;
}

const MEDALS = ['1st', '2nd', '3rd'];

export default async function WinnersPage() {
  const supabase = createClient();
  const { data } = await supabase
    .from('tournaments')
    .select('id, title, slug, starts_at')
    .eq('status', 'completed')
    .order('starts_at', { ascending: false })
    .limit(9);
  const tournaments = (data ?? []) as TournamentRow[];

  const cards = await Promise.all(
    tournaments.map(async (t) => {
      const [{ data: rows }, { data: rules }] = await Promise.all([
        supabase.rpc('tournament_results', { p_tournament: t.id }),
        supabase.from('scoring_rules').select('placement_points, kill_points, tiebreak').eq('tournament_id', t.id).maybeSingle(),
      ]);
      const results = (rows ?? []) as ResultRow[];
      if (!rules || results.length === 0) return { t, podium: [] as Podium[] };

      const names = new Map<string, string>(results.map((r) => [r.registration_id, r.display_name] as [string, string]));
      const byMatch = new Map<string, ScoredEntry[]>();
      for (const r of results) {
        const list = byMatch.get(r.match_id) ?? [];
        list.push({
          entrantId: r.registration_id,
          placement: r.placement,
          kills: r.kills,
          placementPoints: r.placement_points,
          killPoints: r.kill_points,
          totalPoints: r.total_points,
        });
        byMatch.set(r.match_id, list);
      }

      const standings = buildStandings([...byMatch.values()], {
        placementPoints: rules.placement_points as number[],
        killPoints: rules.kill_points as number,
        tiebreak: rules.tiebreak as TiebreakKey[],
      });
      const podium = standings.slice(0, 3).map((s) => ({
        rank: s.rank,
        name: names.get(s.entrantId) ?? 'Entrant',
        points: s.totalPoints,
      }));
      return { t, podium };
    }),
  );

  return (
    <main className="mx-auto max-w-6xl space-y-10 px-6 py-12">
      <PageHeader
        eyebrow="Champions"
        title="Winners"
        description="Top finishers from completed tournaments, ranked by published scoring rules."
      />

      {cards.length === 0 ? (
        <EmptyState
          title="No completed tournaments yet"
          description="Winners appear here once an organizer publishes results for a finished tournament."
          action={{ href: '/tournaments', label: 'See upcoming tournaments' }}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {cards.map(({ t, podium }) => (
            <Link key={t.id} href={`/tournaments/${t.slug}/results`} className="glass-hover block space-y-4 p-6">
              <div className="space-y-1">
                <p className="text-xs uppercase tracking-wider text-muted">{formatIst(t.starts_at)}</p>
                <h2 className="font-display text-base font-bold uppercase leading-tight">{t.title}</h2>
              </div>
              {podium.length === 0 ? (
                <p className="text-sm text-muted">Results are being finalized.</p>
              ) : (
                <ol className="space-y-2">
                  {podium.map((p) => (
                    <li key={p.rank} className="flex items-center justify-between text-sm">
                      <span>
                        <span className="mr-2 font-display text-xs font-bold text-brand-orange">{MEDALS[p.rank - 1] ?? `${p.rank}th`}</span>
                        {p.name}
                      </span>
                      <span className="font-bold text-brand-orange">{p.points} pts</span>
                    </li>
                  ))}
                </ol>
              )}
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}