import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth/session';
import { createMatch, setRoomCredentials } from '@/lib/matches/actions';
import { Notice } from '@/components/Notice';
import { createClient } from '@/lib/supabase/server';
import { param, type SearchParams } from '@/lib/params';

const field = 'w-full rounded-button border border-border bg-background px-3 py-2 text-sm text-text';

export default async function AdminMatchesPage({ params, searchParams }: { params: { id: string }; searchParams: SearchParams }) {
  await requireAdmin();
  const supabase = createClient();
  const { data: t } = await supabase.from('tournaments').select('id, title').eq('id', params.id).maybeSingle();
  if (!t) notFound();
  const { data: matches } = await supabase
    .from('matches')
    .select('id, round_number, match_number, scheduled_at, status')
    .eq('tournament_id', t.id)
    .order('round_number')
    .order('match_number');

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-6 py-12">
      <div>
        <Link href={`/admin/tournaments/${t.id}`} className="text-sm text-muted hover:text-text">← Tournament settings</Link>
        <h1 className="mt-2 font-display text-3xl font-black uppercase">Matches: {t.title}</h1>
      </div>
      <Notice message={param(searchParams, 'message')} error={param(searchParams, 'error')} />

      <section className="glass space-y-4 p-6">
        <h2 className="font-display text-sm font-bold uppercase tracking-wider">Add a match</h2>
        <form action={createMatch} className="grid gap-3 md:grid-cols-4">
          <input type="hidden" name="tournamentId" value={t.id} />
          <input name="roundNumber" type="number" min={1} required placeholder="Round" className={field} />
          <input name="matchNumber" type="number" min={1} required placeholder="Match" className={field} />
          <input name="scheduledAt" type="datetime-local" className={field} aria-label="Scheduled (India time)" />
          <button className="btn-primary" type="submit">Add</button>
        </form>
      </section>

      <section className="space-y-4">
        {(matches ?? []).length === 0 && <p className="text-muted">No matches yet.</p>}
        {(matches ?? []).map((m) => (
          <div key={m.id} className="glass space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium">Round {m.round_number}, match {m.match_number}</p>
                <p className="text-xs uppercase text-muted">{m.status}</p>
              </div>
              <Link href={`/admin/tournaments/${t.id}/matches/${m.id}`} className="btn-secondary">Enter results</Link>
            </div>
            <form action={setRoomCredentials} className="grid gap-3 border-t border-border pt-4 md:grid-cols-2">
              <input type="hidden" name="tournamentId" value={t.id} />
              <input type="hidden" name="matchId" value={m.id} />
              <input name="roomId" required placeholder="Room ID" className={field} />
              <input name="roomPassword" required placeholder="Room password" className={field} autoComplete="off" />
              <label className="space-y-1 text-xs text-muted">
                Room opens (India time)
                <input name="revealAt" type="datetime-local" required className={field} />
              </label>
              <label className="space-y-1 text-xs text-muted">
                Room closes (India time)
                <input name="expiresAt" type="datetime-local" required className={field} />
              </label>
              <div className="md:col-span-2 flex items-center justify-between gap-3">
                <p className="text-xs text-muted">Credentials are encrypted and shown only to confirmed players in the window.</p>
                <button className="btn-secondary" type="submit">Save room details</button>
              </div>
            </form>
          </div>
        ))}
      </section>
    </main>
  );
}
