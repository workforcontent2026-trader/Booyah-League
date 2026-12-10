import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/ui';
import { Notice } from '@/components/Notice';
import { requireAdmin } from '@/lib/auth/session';
import { setRegistrationStatus } from '@/lib/admin/actions';
import { createClient } from '@/lib/supabase/server';
import { param, type SearchParams } from '@/lib/params';

interface Member {
  user_id: string;
  is_active: boolean;
  profiles: { username: string; full_name: string; ff_uid: string | null } | null;
}

interface RegRow {
  id: string;
  registration_code: string;
  status: string;
  teams: { name: string } | null;
  registration_players: Member[];
}

const selectClass = 'rounded-button border border-border bg-background px-3 py-2 text-sm text-text';
const inputClass = 'rounded-button border border-border bg-background px-3 py-2 text-sm text-text placeholder:text-muted';

export default async function TournamentRegistrationsPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: SearchParams;
}) {
  await requireAdmin();
  const supabase = createClient();
  const { data: t } = await supabase.from('tournaments').select('id, title, max_entrants').eq('id', params.id).maybeSingle();
  if (!t) notFound();

  const { data } = await supabase
    .from('registrations')
    .select('id, registration_code, status, created_at, teams(name), registration_players(user_id, is_active, profiles(username, full_name, ff_uid))')
    .eq('tournament_id', params.id)
    .order('created_at', { ascending: true });
  const rows = (data ?? []) as unknown as RegRow[];
  const confirmed = rows.filter((r) => r.status === 'confirmed').length;

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-6 py-12">
      <PageHeader
        eyebrow="Registrations"
        title={t.title}
        description={`${confirmed} of ${t.max_entrants} confirmed. Every change requires a reason and is logged.`}
        actions={
          <a href={`/api/admin/tournaments/${params.id}/export`} className="btn-primary px-4 py-2 text-xs">
            Export CSV
          </a>
        }
      />
      <Notice message={param(searchParams, 'message')} error={param(searchParams, 'error')} />

      {rows.length === 0 && <p className="text-muted">No registrations yet.</p>}

      <ul className="space-y-4">
        {rows.map((r) => {
          const members = r.registration_players.filter((m) => m.is_active);
          const label = r.teams?.name ?? members[0]?.profiles?.username ?? 'Entrant';
          return (
            <li key={r.id} className="glass flex flex-col gap-4 p-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-2">
                <p className="font-medium">
                  {label} <span className="text-xs text-muted">{r.registration_code}</span>
                </p>
                <p className="text-xs uppercase tracking-wider text-muted">{r.status}</p>
                <ul className="space-y-1 text-xs text-muted">
                  {members.map((m) => (
                    <li key={m.user_id}>
                      {m.profiles?.full_name ?? 'Player'} (@{m.profiles?.username ?? 'unknown'}) · UID {m.profiles?.ff_uid ?? 'missing'}
                    </li>
                  ))}
                </ul>
              </div>
              <form action={setRegistrationStatus} className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="tournamentId" value={params.id} />
                <input type="hidden" name="registrationId" value={r.id} />
                <select name="status" defaultValue={r.status} className={selectClass}>
                  <option value="confirmed">Confirmed</option>
                  <option value="rejected">Rejected</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <input name="reason" required minLength={3} placeholder="Reason" className={inputClass} />
                <button className="btn-secondary px-4 py-2 text-xs" type="submit">Save</button>
              </form>
            </li>
          );
        })}
      </ul>
    </main>
  );
}