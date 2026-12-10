import Link from 'next/link';
import { notFound } from 'next/navigation';
import { buildStandings, type ScoredEntry, type TiebreakKey } from '@booyah/shared';
import { formatIst } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';

type ResultRow = {
  registration_id: string;
  display_name: string;
  match_id: string;
  placement: number;
  kills: number;
  placement_points: number;
  kill_points: number;
  total_points: number;
};

export default async function TournamentResultsPage({ params }: { params: { slug: string } }) {
  const supabase = createClient();
  const { data: t } = await supabase.from('tournaments').select('id, title, slug, starts_at, status').eq('slug', params.slug).maybeSingle();
  if (!t || t.status === 'draft') notFound();

  const [{ data: rules }, { data: rows }] = await Promise.all([
    supabase.from('scoring_rules').select('placement_points, kill_points, tiebreak').eq('tournament_id', t.id).maybeSingle(),
    supabase.rpc('tournament_results', { p_tournament: t.id }),
  ]);

  const results = (rows ?? []) as ResultRow[];
  const names = new Map(results.map((r) => [r.registration_id, r.display_name]));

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

  const standings = rules
    ? buildStandings([...byMatch.values()], {
        placementPoints: rules.placement_points as number[],
        killPoints: rules.kill_points as number,
        tiebreak: rules.tiebreak as TiebreakKey[],
      })
    : [];

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-6 py-12">
      <div>
        <Link href={`/tournaments/${t.slug}`} className="text-sm text-muted hover:text-text">← {t.title}</Link>
        <h1 className="mt-2 font-display text-3xl font-black uppercase">Standings</h1>
        <p className="text-sm text-muted">Starts {formatIst(t.starts_at)}</p>
      </div>

      {standings.length === 0 ? (
        <div className="glass p-8 text-center text-muted">Standings appear once the first match result is published.</div>
      ) : (
        <section className="glass p-6">
          <div className="table-wrap overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-muted">
                <tr>
                  <th className="py-2 pr-4">#</th>
                  <th className="py-2 pr-4">Entrant</th>
                  <th className="py-2 pr-4 text-right">Matches</th>
                  <th className="py-2 pr-4 text-right">Wins</th>
                  <th className="py-2 pr-4 text-right">Kills</th>
                  <th className="py-2 text-right">Points</th>
                </tr>
              </thead>
              <tbody>
                {standings.map((s) => (
                  <tr key={s.entrantId} className="border-t border-border">
                    <td className={`py-3 pr-4 ${s.rank === 1 ? 'font-bold text-brand-orange' : ''}`}>{s.rank}</td>
                    <td className="py-3 pr-4 font-medium">{names.get(s.entrantId) ?? 'Entrant'}</td>
                    <td className="py-3 pr-4 text-right">{s.matchesPlayed}</td>
                    <td className="py-3 pr-4 text-right">{s.wins}</td>
                    <td className="py-3 pr-4 text-right">{s.kills}</td>
                    <td className="py-3 text-right font-bold text-brand-orange">{s.totalPoints}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-muted">Ties are broken by total points, then wins, then kills.</p>
        </section>
      )}

      {byMatch.size > 0 && (
        <section className="glass p-6">
          <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wider">Match results</h2>
          <p className="text-sm text-muted">{byMatch.size} match{byMatch.size === 1 ? '' : 'es'} published.</p>
        </section>
      )}
    </main>
  );
}
