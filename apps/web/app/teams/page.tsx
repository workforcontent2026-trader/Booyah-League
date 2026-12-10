import Link from 'next/link';
import { TEAM_MAX_MEMBERS } from '@booyah/shared';
import { requireProfile } from '@/lib/auth/session';
import { createTeam, respondToInvitation } from '@/lib/teams/actions';
import { createClient } from '@/lib/supabase/server';
import { param, type SearchParams } from '@/lib/params';

export default async function TeamsPage({ searchParams }: { searchParams: SearchParams }) {
  const profile = await requireProfile();
  const supabase = createClient();

  const [{ data: memberships }, { data: invites }] = await Promise.all([
    supabase.from('team_members').select('role, teams(id, name)').eq('user_id', profile.id),
    supabase
      .from('team_invitations')
      .select('id, teams(name)')
      .eq('invited_user_id', profile.id)
      .eq('status', 'pending'),
  ]);

  const teams = (memberships ?? []) as unknown as { role: string; teams: { id: string; name: string } | null }[];
  const pending = (invites ?? []) as unknown as { id: string; teams: { name: string } | null }[];
  const message = param(searchParams, 'message');
  const error = param(searchParams, 'error');

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-6 py-12">
      <header>
        <p className="font-display text-xs tracking-[0.3em] text-muted">SQUADS</p>
        <h1 className="font-display text-3xl font-black uppercase">Teams</h1>
        <p className="mt-2 text-muted">Teams can have up to {TEAM_MAX_MEMBERS} members. Each Free Fire UID can appear only once per team.</p>
      </header>

      {message && <p role="status" className="rounded-button border border-status-freeEntry/40 bg-status-freeEntry/10 px-4 py-3 text-sm">{message}</p>}
      {error && <p role="alert" className="rounded-button border border-status-live/50 bg-status-live/10 px-4 py-3 text-sm">{error}</p>}

      {pending.length > 0 && (
        <section className="glass space-y-4 p-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider">Invitations</h2>
          <ul className="divide-y divide-border">
            {pending.map((inv) => (
              <li key={inv.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>{inv.teams?.name ?? 'A team'} invited you.</span>
                <div className="flex gap-2">
                  <form action={respondToInvitation}>
                    <input type="hidden" name="invitationId" value={inv.id} />
                    <input type="hidden" name="decision" value="accept" />
                    <button className="btn-primary" type="submit">Accept</button>
                  </form>
                  <form action={respondToInvitation}>
                    <input type="hidden" name="invitationId" value={inv.id} />
                    <input type="hidden" name="decision" value="decline" />
                    <button className="btn-secondary" type="submit">Decline</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="glass space-y-4 p-6">
        <h2 className="font-display text-sm font-bold uppercase tracking-wider">Your teams</h2>
        {teams.length === 0 ? (
          <p className="text-sm text-muted">You are not on a team yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {teams.map((m) => m.teams && (
              <li key={m.teams.id} className="flex items-center justify-between py-3">
                <span>
                  <span className="font-medium">{m.teams.name}</span>
                  <span className="ml-2 text-xs uppercase text-muted">{m.role}</span>
                </span>
                <Link href={`/teams/${m.teams.id}`} className="btn-secondary">Open</Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="glass space-y-4 p-6">
        <h2 className="font-display text-sm font-bold uppercase tracking-wider">Create a team</h2>
        <p className="text-sm text-muted">You become the team leader. You need a Free Fire UID on your profile first.</p>
        <form action={createTeam} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Team name</span>
            <input name="name" required minLength={2} maxLength={40} className="w-full rounded-button border border-border bg-background px-4 py-3 text-text" />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Logo link (optional, https)</span>
            <input name="logoUrl" type="url" className="w-full rounded-button border border-border bg-background px-4 py-3 text-text" />
          </label>
          <button className="btn-primary" type="submit">Create team</button>
        </form>
      </section>
    </main>
  );
}
