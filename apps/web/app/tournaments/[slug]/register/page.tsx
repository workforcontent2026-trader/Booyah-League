import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ENTRANT_SIZE } from '@booyah/shared';
import { requireProfile } from '@/lib/auth/session';
import { registerTeam } from '@/lib/registration/actions';
import { createClient } from '@/lib/supabase/server';
import { param, type SearchParams } from '@/lib/params';

export default async function RegisterTeamPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: SearchParams;
}) {
  await requireProfile();
  const supabase = createClient();
  const { data: t } = await supabase
    .from('tournaments')
    .select('id, slug, title, game_mode, status, registration_deadline')
    .eq('slug', params.slug)
    .maybeSingle();
  if (!t || t.status === 'draft') redirect('/tournaments');
  if (t.game_mode === 'solo') redirect(`/tournaments/${t.slug}`);

  const needed = ENTRANT_SIZE[t.game_mode as 'duo' | 'squad'];
  const error = param(searchParams, 'error');
  const teamId = param(searchParams, 'team');

  const { data: leaderships } = await supabase
    .from('team_members')
    .select('team_id, teams(id, name)')
    .eq('role', 'leader');
  const teams = (leaderships ?? []) as unknown as { team_id: string; teams: { id: string; name: string } | null }[];

  let roster: { user_id: string; username: string; ff_uid: string | null; full_name: string }[] = [];
  if (teamId) {
    const { data } = await supabase.rpc('team_roster', { p_team: teamId });
    roster = (data ?? []) as typeof roster;
  }

  const open = t.status === 'registration_open' && new Date(t.registration_deadline).getTime() > Date.now();

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <p className="font-display text-xs tracking-[0.3em] text-muted">REGISTER A TEAM</p>
      <h1 className="font-display text-3xl font-black uppercase">{t.title}</h1>
      <p className="mt-2 text-muted">Team leaders choose a team, then select exactly {needed} players from that roster.</p>

      {error && <p role="alert" className="mt-6 rounded-button border border-status-live/50 bg-status-live/10 px-4 py-3 text-sm">{error}</p>}
      {!open && <p className="mt-6 text-sm text-muted">Registration is closed.</p>}

      <section className="glass mt-8 space-y-4 p-6">
        <h2 className="font-display text-sm font-bold uppercase tracking-wider">1. Choose your team</h2>
        {teams.length === 0 ? (
          <p className="text-sm text-muted">
            You are not a leader of any team. <Link href="/teams" className="text-brand-orange hover:underline">Create or manage a team</Link>.
          </p>
        ) : (
          <form method="get" className="flex flex-wrap gap-3">
            <input type="hidden" name="" value="" disabled />
            <select name="team" defaultValue={teamId ?? ''} className="flex-1 rounded-button border border-border bg-background px-4 py-3 text-text">
              <option value="" disabled>Select a team</option>
              {teams.map((x) => (
                <option key={x.team_id} value={x.team_id}>{x.teams?.name ?? 'Team'}</option>
              ))}
            </select>
            <button className="btn-secondary" type="submit">Load roster</button>
          </form>
        )}
      </section>

      {teamId && open && (
        <section className="glass mt-6 space-y-4 p-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider">2. Select {needed} players</h2>
          <form action={registerTeam} className="space-y-4">
            <input type="hidden" name="slug" value={t.slug} />
            <input type="hidden" name="teamId" value={teamId} />
            <ul className="divide-y divide-border">
              {roster.map((m) => (
                <li key={m.user_id} className="flex items-center justify-between gap-4 py-3">
                  <label className="flex items-center gap-3">
                    <input type="checkbox" name="players" value={m.user_id} disabled={!m.ff_uid} className="h-4 w-4 accent-orange-500" />
                    <span>
                      <span className="font-medium">{m.username}</span>
                      <span className="block text-xs text-muted">{m.full_name}</span>
                    </span>
                  </label>
                  <span className="text-xs text-muted">{m.ff_uid ? `UID ${m.ff_uid}` : 'Missing UID'}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted">Select exactly {needed}. Players with a missing UID cannot be selected.</p>
            <button className="btn-primary w-full" type="submit">Register team</button>
          </form>
        </section>
      )}
    </main>
  );
}
