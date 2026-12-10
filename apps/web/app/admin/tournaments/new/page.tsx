import { TournamentForm } from '@/components/TournamentForm';
import { requireAdmin } from '@/lib/auth/session';
import { createTournament } from '@/lib/tournaments/actions';
import { param, type SearchParams } from '@/lib/params';

export default async function NewTournamentPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const error = param(searchParams, 'error');
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-12">
      <h1 className="font-display text-3xl font-black uppercase">New tournament</h1>
      <p className="text-muted">Tournaments start as drafts. Publish them when the rules and scoring are final.</p>
      {error && <p role="alert" className="rounded-button border border-status-live/50 bg-status-live/10 px-4 py-3 text-sm">{error}</p>}
      <TournamentForm action={createTournament} submitLabel="Create draft" />
    </main>
  );
}
