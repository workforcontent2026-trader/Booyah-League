import { requireStaff } from '@/lib/auth/session';
import { resolveDispute } from '@/lib/matches/actions';
import { Notice } from '@/components/Notice';
import { createClient } from '@/lib/supabase/server';
import { param, type SearchParams } from '@/lib/params';

type DisputeRow = {
  id: string;
  reason: string;
  evidence_url: string | null;
  status: string;
  created_at: string;
  matches: { round_number: number; match_number: number } | null;
  reporter: { username: string } | null;
};

export default async function AdminDisputesPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const supabase = createClient();
  const { data } = await supabase
    .from('disputes')
    .select('id, reason, evidence_url, status, created_at, matches(round_number, match_number), reporter:profiles!reporter_id(username)')
    .order('created_at', { ascending: false })
    .limit(100);
  const rows = (data ?? []) as unknown as DisputeRow[];

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-6 py-12">
      <h1 className="font-display text-3xl font-black uppercase">Disputes</h1>
      <p className="text-muted">Review each report with the match results and evidence. Record the decision and reason.</p>
      <Notice message={param(searchParams, 'message')} error={param(searchParams, 'error')} />

      {rows.length === 0 && <p className="text-muted">No disputes filed.</p>}
      {rows.map((d) => (
        <div key={d.id} className="glass space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-medium">
              Round {d.matches?.round_number ?? '?'}, match {d.matches?.match_number ?? '?'} · by {d.reporter?.username ?? 'player'}
            </span>
            <span className="text-xs uppercase text-muted">{d.status}</span>
          </div>
          <p className="whitespace-pre-wrap text-sm">{d.reason}</p>
          {d.evidence_url && (
            <a href={d.evidence_url} target="_blank" rel="noopener noreferrer" className="text-sm text-brand-orange hover:underline">
              View evidence
            </a>
          )}
          {d.status === 'open' && (
            <form action={resolveDispute} className="grid gap-3 md:grid-cols-[1fr_auto_auto]">
              <input type="hidden" name="disputeId" value={d.id} />
              <input name="resolution" required minLength={5} placeholder="Decision note" className="rounded-button border border-border bg-background px-3 py-2 text-sm text-text" />
              <button name="decision" value="resolved" className="btn-primary" type="submit">Uphold</button>
              <button name="decision" value="rejected" className="btn-secondary" type="submit">Reject</button>
            </form>
          )}
        </div>
      ))}
    </main>
  );
}
