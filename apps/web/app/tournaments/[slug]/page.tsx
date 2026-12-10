import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FORMAT_LABELS, GAME_LABELS, MODE_LABELS, TOURNAMENT_LABELS } from '@booyah/shared';
import { StatusBadge, badgeKindFor } from '@/components/StatusBadge';
import { getSessionProfile } from '@/lib/auth/session';
import { cancelRegistration, registerSolo } from '@/lib/registration/actions';
import { formatIst } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import { param, type SearchParams } from '@/lib/params';

export default async function TournamentDetailPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: SearchParams;
}) {
  const supabase = createClient();
  const { data: t } = await supabase.from('tournaments').select('*').eq('slug', params.slug).maybeSingle();
  if (!t || t.status === 'draft') notFound();

  const [{ data: rules }, { data: count }, { data: participants }] = await Promise.all([
    supabase.from('scoring_rules').select('placement_points, kill_points').eq('tournament_id', t.id).maybeSingle(),
    supabase.rpc('tournament_entry_count', { p_tournament: t.id }),
    supabase.rpc('tournament_participants', { p_tournament: t.id }),
  ]);

  const { user, profile } = await getSessionProfile();
  let myRegistration: { id: string; status: string; team_name: string | null } | null = null;
  if (user) {
    const { data } = await supabase
      .from('registrations')
      .select('id, status, teams(name)')
      .eq('tournament_id', t.id)
      .eq('registered_by', user.id)
      .in('status', ['pending', 'confirmed'])
      .maybeSingle();
    if (data) {
      myRegistration = {
        id: data.id,
        status: data.status,
        team_name: (data as { teams?: { name?: string } | null }).teams?.name ?? null,
      };
    }
  }

  const error = param(searchParams, 'error');
  const message = param(searchParams, 'message');
  const now = Date.now();
  const open = t.status === 'registration_open' && new Date(t.registration_deadline).getTime() > now;
  const full = (count ?? 0) >= t.max_entrants;
  const entrantLabel = t.game_mode === 'solo' ? 'players' : 'squads';

  let registerPanel: React.ReactNode;
  if (!user) {
    registerPanel = (
      <Link href={`/login?next=/tournaments/${t.slug}`} className="btn-primary w-full">Sign in to register</Link>
    );
  } else if (!profile) {
    registerPanel = <Link href="/onboarding" className="btn-primary w-full">Complete your profile to register</Link>;
  } else if (!profile.phone) {
    registerPanel = <Link href='/profile' className='btn-primary w-full'>Add your phone number to register</Link>;
  } else if (!profile.ff_uid) {
    registerPanel = <Link href="/profile" className="btn-primary w-full">Add your Free Fire UID to register</Link>;
  } else if (myRegistration) {
    registerPanel = (
      <div className="space-y-3 text-sm">
        <p>Your registration: <b>{myRegistration.status}</b>{myRegistration.team_name ? ` as ${myRegistration.team_name}` : ''}.</p>
        {open && (
          <form action={cancelRegistration}>
            <input type="hidden" name="registrationId" value={myRegistration.id} />
            <input type="hidden" name="slug" value={t.slug} />
            <button className="btn-secondary w-full" type="submit">Cancel registration</button>
          </form>
        )}
      </div>
    );
  } else if (!open) {
    registerPanel = <p className="text-sm text-muted">Registration is closed for this tournament.</p>;
  } else if (full) {
    registerPanel = <p className="text-sm text-muted">This tournament is full.</p>;
  } else if (t.game_mode === 'solo') {
    registerPanel = (
      <form action={registerSolo}>
        <input type="hidden" name="slug" value={t.slug} />
        <button className="btn-primary w-full" type="submit">Register for free</button>
      </form>
    );
  } else {
    registerPanel = (
      <Link href={`/tournaments/${t.slug}/register`} className="btn-primary w-full">
        Register a {t.game_mode === 'duo' ? 'duo' : 'squad'} (team leaders)
      </Link>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
        <section className="space-y-8">
          <div className="glass overflow-hidden">
            <div className="h-56 w-full bg-[linear-gradient(135deg,rgba(255,106,19,0.6),rgba(139,61,255,0.6))]">
              {t.banner_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={t.banner_url} alt="" className="h-full w-full object-cover" />
              )}
            </div>
            <div className="space-y-4 p-6">
              <div className="flex flex-wrap gap-2">
                <StatusBadge kind="freeEntry" />
                <StatusBadge kind={badgeKindFor(t.status)} />
              </div>
              <h1 className="font-display text-3xl font-black uppercase">{t.title}</h1>
              {t.description && <p className="whitespace-pre-wrap text-muted">{t.description}</p>}
            </div>
          </div>

          {message && <p role="status" className="rounded-button border border-status-freeEntry/40 bg-status-freeEntry/10 px-4 py-3 text-sm">{message}</p>}
          {error && <p role="alert" className="rounded-button border border-status-live/50 bg-status-live/10 px-4 py-3 text-sm">{error}</p>}

          <section className="glass grid gap-4 p-6 sm:grid-cols-2">
            <Info label="Game" value={GAME_LABELS[t.game_version as keyof typeof GAME_LABELS]} />
            <Info label="Mode" value={MODE_LABELS[t.game_mode as keyof typeof MODE_LABELS]} />
            <Info label="Format" value={FORMAT_LABELS[t.format as keyof typeof FORMAT_LABELS]} />
            <Info label="Map" value={t.map_name ?? 'To be announced'} />
            <Info label="Entrants" value={`${count ?? 0} of ${t.max_entrants} ${entrantLabel}`} />
            <Info label="Minimum age" value={`${t.min_age}+`} />
            <Info label="Registration closes" value={formatIst(t.registration_deadline)} />
            <Info label="Starts" value={formatIst(t.starts_at)} />
          </section>

          <section className="glass space-y-3 p-6">
            <h2 className="font-display text-lg font-bold uppercase">Scoring</h2>
            {rules ? (
              <>
                <p className="text-sm text-muted">
                  Placement points: {(rules.placement_points as number[]).map((p, i) => `${i + 1}${ordinal(i + 1)} ${p}`).join(', ')}.
                  Each kill: {rules.kill_points} point{rules.kill_points === 1 ? '' : 's'}.
                </p>
                <p className="text-sm text-muted">Ties are broken by total points, then wins, then kills.</p>
              </>
            ) : (
              <p className="text-sm text-muted">Scoring is being finalized.</p>
            )}
          </section>

          <section className="glass space-y-3 p-6">
            <h2 className="font-display text-lg font-bold uppercase">Rules and instructions</h2>
            <p className="whitespace-pre-wrap text-sm text-muted">{t.rules_md ?? 'Rules will be published before registration closes.'}</p>
            <p className="text-sm">
              Read the{' '}
              <Link href="/rules" className="text-brand-orange hover:underline">full rules and fair play policy</Link>.
            </p>
          </section>

          <section className="glass space-y-3 p-6">
            <h2 className="font-display text-lg font-bold uppercase">Registered {entrantLabel}</h2>
            {(participants ?? []).length === 0 ? (
              <p className="text-sm text-muted">No one has registered yet.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {(participants as { display_name: string; team_name: string | null }[]).map((p, i) => (
                  <li key={i} className="py-2">
                    {p.display_name}
                    {p.team_name && p.team_name !== p.display_name && <span className="text-muted"> · {p.team_name}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </section>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div className="glass space-y-4 p-6">
            <h2 className="font-display text-lg font-bold uppercase">Register</h2>
            <p className="text-sm text-muted">
              Status: {open ? TOURNAMENT_LABELS.registrationOpen : TOURNAMENT_LABELS.registrationClosed}
            </p>
            {registerPanel}
          </div>
          <Link href="/tournaments" className="block text-center text-sm text-muted hover:text-text">Back to all tournaments</Link>
        </aside>
      </div>
    </main>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-muted">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}

function ordinal(n: number): string {
  if (n % 100 >= 11 && n % 100 <= 13) return 'th';
  return ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th';
}
