import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth/session';
import { recordResults } from '@/lib/matches/actions';
import { Notice } from '@/components/Notice';
import { createClient } from '@/lib/supabase/server';
import { param, type SearchParams } from '@/lib/params';

const field = 'w-24 rounded-button border border-border bg-background px-3 py-2 text-sm text-text';

type Reg = {
  id: string;
  teams: { name: string } | null;
  registration_players: { user_id: string; is_active: boolean; profiles: { username: string } | null }[];
};

export default async function MatchResultsPage({ params, searchParams }: { params: { id: string; matchId: string }; searchParams: SearchParams }) {
  await requireAdmin();
  const supabase = createClient();
  const { data: m } = await supabase.from('matches').select('id, tournament_id, round_number, match_number, status').eq('id', params.matchId).maybeSingle();
  if (!m || m.tournament_id !== params.id) notFound();

  const [{ data: regs }, { data: existing }] = await Promise.all([
    supabase
      .from('registrations')
      .select('id, teams(name), registration_players(user_id, is_active, profiles(username))')
      .eq('tournament_id', params.id)
      .eq('status', 'confirmed'),
    supabase.from('match_results').select('registration_id, placement, kills, match_player_stats(user_id, kills)').eq('match_id', m.id),
  ]);

  const prior = new Map(
    ((existing ?? []) as unknown as { registration_id: string; placement: number; kills: number; match_player_stats: { user_id: string; kills: number }[] }[])
      .map((r) => [r.registration_id, r]),
  );
  const rows = (regs ?? []) as unknown as Reg[];

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-6 py-12">
      <Link href={`/admin/tournaments/${params.id}/matches`} className="text-sm text-muted hover:text-text">← Matches</Link>
      <h1 className="font-display text-3xl font-black uppercase">Results: round {m.round_number}, match {m.match_number}</h1>
      <p className="text-sm text-muted">
        Enter a placement for every confirmed entrant. Points are calculated from the tournament&apos;s scoring rules.
        Saving again replaces the previous results and is recorded in the audit log.
      </p>
      <Notice message={param(searchParams, 'message')} error={param(searchParams, 'error')} />

      <form action={recordResults} className="glass space-y-6 p-6">
        <input type="hidden" name="tournamentId" value={params.id} />
        <input type="hidden" name="matchId" value={m.id} />

        <div className="table-wrap overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 pr-4">Entrant</th>
                <th className="py-2 pr-4">Placement</th>
                <th className="py-2 pr-4">Squad kills</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const old = prior.get(r.id);
                const members = r.registration_players.filter((p) => p.is_active);
                const label = r.teams?.name ?? members[0]?.profiles?.username ?? 'Entrant';
                return (
                  <>
                    <tr key={r.id} className="border-t border-border">
                      <td className="py-3 pr-4 font-medium">{label}</td>
                      <td className="py-3 pr-4">
                        <input name={`place_${r.id}`} type="number" min={1} max={rows.length} defaultValue={old?.placement} className={field} />
                      </td>
                      <td className="py-3 pr-4">
                        <input name={`kills_${r.id}`} type="number" min={0} max={99} defaultValue={old?.kills ?? 0} className={field} />
                      </td>
                    </tr>
                    {members.length > 1 && (
                      <tr key={`${r.id}-players`}>
                        <td colSpan={3} className="pb-4 pl-4 text-xs text-muted">
                          <div className="flex flex-wrap gap-4">
                            {members.map((p) => {
                              const k = old?.match_player_stats.find((s) => s.user_id === p.user_id)?.kills;
                              return (
                                <label key={p.user_id} className="flex items-center gap-2">
                                  {p.profiles?.username ?? 'Player'} kills
                                  <input name={`pk_${r.id}_${p.user_id}`} type="number" min={0} max={99} defaultValue={k} className="w-20 rounded-button border border-border bg-background px-2 py-1 text-text" />
                                </label>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
        </div>

        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Reason for this entry (required)</span>
          <textarea name="reason" required minLength={3} rows={2} className="w-full rounded-button border border-border bg-background px-4 py-3 text-text" placeholder="For example: initial entry from match screenshots, or correction after dispute review" />
        </label>
        <button className="btn-primary w-full" type="submit">Save results</button>
      </form>
    </main>
  );
}
