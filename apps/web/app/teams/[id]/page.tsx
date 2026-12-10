import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TEAM_MAX_MEMBERS } from '@booyah/shared';
import { requireProfile } from '@/lib/auth/session';
import { inviteToTeam, leaveTeam, removeMember } from '@/lib/teams/actions';
import { createClient } from '@/lib/supabase/server';
import { param, type SearchParams } from '@/lib/params';

export default async function TeamDetailPage({ params, searchParams }: { params: { id: string }; searchParams: SearchParams }) {
  const profile = await requireProfile();
  const supabase = createClient();

  const { data: team } = await supabase.from('teams').select('id, name').eq('id', params.id).maybeSingle();
  if (!team) notFound();

  const { data: roster, error: rosterError } = await supabase.rpc('team_roster', { p_team: params.id });
  const members = (roster ?? []) as {
    user_id: string;
    username: string;
    full_name: string;
    ff_ign: string | null;
    ff_uid: string | null;
    role: 'leader' | 'member';
  }[];
  const me = members.find((m) => m.user_id === profile.id);
  const isLeader = me?.role === 'leader';
  const { data: invites } = isLeader
    ? await supabase.from('team_invitations').select('id, status, profiles!team_invitations_invited_user_id_fkey(username)').eq('team_id', params.id).eq('status', 'pending')
    : { data: [] };

  const message = param(searchParams, 'message');
  const error = param(searchParams, 'error');

  if (rosterError || !me) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="font-display text-3xl font-black uppercase">{team.name}</h1>
        <p className="mt-4 text-muted">Only team members can view this team&apos;s roster.</p>
        <Link href="/teams" className="mt-6 inline-block text-brand-orange hover:underline">Back to teams</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-6 py-12">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-display text-xs tracking-[0.3em] text-muted">TEAM</p>
          <h1 className="font-display text-3xl font-black uppercase">{team.name}</h1>
          <p className="text-muted">{members.length} of {TEAM_MAX_MEMBERS} members</p>
        </div>
        {!isLeader && (
          <form action={leaveTeam}>
            <input type="hidden" name="teamId" value={team.id} />
            <button className="btn-secondary" type="submit">Leave team</button>
          </form>
        )}
      </header>

      {message && <p role="status" className="rounded-button border border-status-freeEntry/40 bg-status-freeEntry/10 px-4 py-3 text-sm">{message}</p>}
      {error && <p role="alert" className="rounded-button border border-status-live/50 bg-status-live/10 px-4 py-3 text-sm">{error}</p>}

      <section className="glass p-6">
        <h2 className="mb-4 font-display text-sm font-bold uppercase tracking-wider">Roster</h2>
        <div className="table-wrap overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 pr-4">Player</th>
                <th className="py-2 pr-4">In-game name</th>
                <th className="py-2 pr-4">Free Fire UID</th>
                <th className="py-2 pr-4">Role</th>
                {isLeader && <th className="py-2" />}
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.user_id} className="border-t border-border">
                  <td className="py-3 pr-4">
                    <span className="font-medium">{m.username}</span>
                    <span className="block text-xs text-muted">{m.full_name}</span>
                  </td>
                  <td className="py-3 pr-4">{m.ff_ign ?? '—'}</td>
                  <td className="py-3 pr-4 font-mono">{m.ff_uid ?? <span className="text-status-live">Missing</span>}</td>
                  <td className="py-3 pr-4 uppercase text-xs">{m.role}</td>
                  {isLeader && (
                    <td className="py-3 text-right">
                      {m.role !== 'leader' && (
                        <form action={removeMember}>
                          <input type="hidden" name="teamId" value={team.id} />
                          <input type="hidden" name="userId" value={m.user_id} />
                          <button className="btn-secondary text-xs" type="submit">Remove</button>
                        </form>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {isLeader && (
        <section className="glass space-y-5 p-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider">Invite a player</h2>
          <form action={inviteToTeam} className="flex flex-wrap gap-3">
            <input type="hidden" name="teamId" value={team.id} />
            <input name="username" required placeholder="Username" className="flex-1 rounded-button border border-border bg-background px-4 py-3 text-text" />
            <button className="btn-primary" type="submit">Send invite</button>
          </form>
          {(invites ?? []).length > 0 && (
            <div className="text-sm text-muted">
              Pending: {(invites as unknown as { profiles: { username: string } | null }[]).map((i) => i.profiles?.username ?? 'player').join(', ')}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
