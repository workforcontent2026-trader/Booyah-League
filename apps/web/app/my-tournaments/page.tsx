import Link from 'next/link';
import { requireProfile } from '@/lib/auth/session';
import { cancelRegistration } from '@/lib/registration/actions';
import { formatIst } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import { param, type SearchParams } from '@/lib/params';

export default async function MyTournamentsPage({ searchParams }: { searchParams: SearchParams }) {
  const profile = await requireProfile();
  const supabase = createClient();
  const { data } = await supabase
    .from('registrations')
    .select('id, status, created_at, tournaments(title, slug, starts_at, status, registration_deadline), teams(name)')
    .eq('registered_by', profile.id)
    .order('created_at', { ascending: false });
  const rows = (data ?? []) as unknown as {
    id: string;
    status: string;
    created_at: string;
    tournaments: { title: string; slug: string; starts_at: string; status: string; registration_deadline: string } | null;
    teams: { name: string } | null;
  }[];

  const message = param(searchParams, 'message');
  const error = param(searchParams, 'error');

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-6 py-12">
      <h1 className="font-display text-3xl font-black uppercase">My tournaments</h1>
      {message && <p role="status" className="rounded-button border border-status-freeEntry/40 bg-status-freeEntry/10 px-4 py-3 text-sm">{message}</p>}
      {error && <p role="alert" className="rounded-button border border-status-live/50 bg-status-live/10 px-4 py-3 text-sm">{error}</p>}

      {rows.length === 0 ? (
        <div className="glass p-8 text-center text-muted">
          You have not registered for a tournament yet. <Link href="/tournaments" className="text-brand-orange hover:underline">Browse tournaments</Link>.
        </div>
      ) : (
        <ul className="space-y-4">
          {rows.map((r) => {
            const t = r.tournaments;
            const canCancel = r.status === 'confirmed' && t?.status === 'registration_open' && new Date(t.registration_deadline).getTime() > Date.now();
            return (
              <li key={r.id} className="glass flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <p className="font-display text-lg font-bold uppercase">{t?.title ?? 'Tournament'}</p>
                  <p className="text-sm text-muted">
                    {r.teams?.name ? `Team ${r.teams.name} · ` : ''}Status: <b className="text-text">{r.status}</b> · Starts {formatIst(t?.starts_at)}
                  </p>
                </div>
                <div className="flex gap-3">
                  {t && <Link href={`/tournaments/${t.slug}`} className="btn-secondary">View</Link>}
                  {canCancel && (
                    <form action={cancelRegistration}>
                      <input type="hidden" name="registrationId" value={r.id} />
                      <button className="btn-secondary" type="submit">Cancel</button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
