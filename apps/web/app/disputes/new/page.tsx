import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { requireProfile } from '@/lib/auth/session';
import { createDispute } from '@/lib/matches/actions';
import { Notice } from '@/components/Notice';
import { createClient } from '@/lib/supabase/server';
import { param, type SearchParams } from '@/lib/params';

export default async function NewDisputePage({ searchParams }: { searchParams: SearchParams }) {
  const profile = await requireProfile();
  const matchId = param(searchParams, 'match');
  if (!matchId) redirect('/my-tournaments');

  const supabase = createClient();
  const { data: m } = await supabase.from('matches').select('id, tournament_id, round_number, match_number, status').eq('id', matchId).maybeSingle();
  if (!m) notFound();

  const { data: rp } = await supabase
    .from('registration_players')
    .select('registration_id')
    .eq('tournament_id', m.tournament_id)
    .eq('user_id', profile.id)
    .eq('is_active', true)
    .maybeSingle();
  if (!rp) redirect('/my-tournaments');

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-6 py-12">
      <Link href={`/matches/${m.id}`} className="text-sm text-muted hover:text-text">← Match</Link>
      <h1 className="font-display text-3xl font-black uppercase">Dispute a result</h1>
      <p className="text-muted">Round {m.round_number}, match {m.match_number}. Describe what looks wrong and include evidence if you have it. Reports that are false or abusive may lead to moderation action.</p>
      <Notice error={param(searchParams, 'error')} />

      <form action={createDispute} className="glass space-y-5 p-6">
        <input type="hidden" name="matchId" value={m.id} />
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">What is wrong? (10 to 1000 characters)</span>
          <textarea name="reason" required minLength={10} maxLength={1000} rows={5} className="w-full rounded-button border border-border bg-background px-4 py-3 text-text" />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Evidence link (optional, https)</span>
          <input name="evidenceUrl" type="url" placeholder="https://" className="w-full rounded-button border border-border bg-background px-4 py-3 text-text" />
          <span className="block text-xs text-muted">Screenshots or a recording, uploaded to a link you control.</span>
        </label>
        <button className="btn-primary w-full" type="submit">Submit dispute</button>
      </form>
    </main>
  );
}
