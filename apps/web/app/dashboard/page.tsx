import Link from 'next/link';
import { GAME_LABELS } from '@booyah/shared';
import { EmptyState, PageHeader, ProgressBar, Section, StatCard } from '@/components/ui';
import { Notice } from '@/components/Notice';
import { StatusBadge, badgeKindFor } from '@/components/StatusBadge';
import { requireProfile, STAFF_ROLES } from '@/lib/auth/session';
import { signOut } from '@/lib/auth/actions';
import { formatIst } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import { param, type SearchParams } from '@/lib/params';

interface RegRow {
  id: string;
  status: string;
  tournaments: { title: string; slug: string; starts_at: string; status: string } | null;
  teams: { name: string } | null;
}

export default async function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  const profile = await requireProfile();
  const supabase = createClient();
  const isStaff = STAFF_ROLES.includes(profile.role);

  const [{ data: regRows }, { count: unread }, { count: teams }] = await Promise.all([
    supabase
      .from('registrations')
      .select('id, status, created_at, tournaments(title, slug, starts_at, status), teams(name)')
      .eq('registered_by', profile.id)
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', profile.id)
      .is('read_at', null),
    supabase.from('team_members').select('team_id', { count: 'exact', head: true }).eq('user_id', profile.id),
  ]);

  const registrations = (regRows ?? []) as unknown as RegRow[];
  const setupChecks = [!!profile.ff_ign, !!profile.ff_uid, (teams ?? 0) > 0, registrations.length > 0];
  const setupPercent = Math.round((setupChecks.filter(Boolean).length / setupChecks.length) * 100);
  const firstName = profile.full_name.split(' ')[0] ?? profile.username;

  const quickActions = [
    { href: '/tournaments', label: 'Browse tournaments', text: 'Find open events and register.' },
    { href: '/my-tournaments', label: 'My tournaments', text: 'Track registrations and match days.' },
    { href: '/teams', label: 'Teams', text: 'Create a squad or manage invitations.' },
    { href: '/notifications', label: 'Notifications', text: 'Room details, results, and updates.' },
    { href: '/profile', label: 'Profile', text: 'Keep your UID and in-game name current.' },
    { href: '/help', label: 'Help center', text: 'Step-by-step guides for every feature.' },
  ];

  return (
    <main className="mx-auto max-w-5xl space-y-12 px-6 py-12">
      <PageHeader
        eyebrow="Dashboard"
        title={`Welcome, ${firstName}`}
        description={`@${profile.username} · ${GAME_LABELS[profile.preferred_game]}`}
        actions={
          <>
            {isStaff && <Link href="/admin" className="btn-secondary px-4 py-2 text-xs">Admin</Link>}
            <form action={signOut}>
              <button type="submit" className="btn-secondary px-4 py-2 text-xs">Sign out</button>
            </form>
          </>
        }
      />

      <Notice message={param(searchParams, 'message')} error={param(searchParams, 'error')} />

      {setupPercent < 100 && (
        <section className="glass space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-medium">Your setup is {setupPercent}% complete</p>
              <p className="text-sm text-muted">Finish the checklist to be ready for your first tournament.</p>
            </div>
            <Link href="/getting-started" className="btn-primary px-4 py-2 text-xs">Continue setup</Link>
          </div>
          <ProgressBar percent={setupPercent} />
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Registrations" value={registrations.length} hint="Your most recent entries" />
        <StatCard label="Teams" value={teams ?? 0} />
        <StatCard label="Unread notifications" value={unread ?? 0} />
      </section>

      <Section title="Quick actions">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickActions.map((a) => (
            <Link key={a.href} href={a.href} className="glass-hover block p-5">
              <p className="font-display text-sm font-bold uppercase">{a.label}</p>
              <p className="mt-2 text-sm text-muted">{a.text}</p>
            </Link>
          ))}
        </div>
      </Section>

      <Section title="Recent registrations" action={{ href: '/my-tournaments', label: 'View all' }}>
        {registrations.length === 0 ? (
          <EmptyState
            title="No registrations yet"
            description="Find an open tournament and register. Solo players can register in one click. Duo and squad teams are registered by the team leader."
            action={{ href: '/tournaments', label: 'Browse tournaments' }}
          />
        ) : (
          <ul className="glass divide-y divide-border">
            {registrations.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="space-y-2">
                  {r.tournaments && <StatusBadge kind={badgeKindFor(r.tournaments.status)} />}
                  <p className="font-medium">{r.tournaments?.title ?? 'Tournament'}</p>
                  <p className="text-xs text-muted">
                    {r.teams?.name ? `Team ${r.teams.name} · ` : ''}Status: {r.status} · Starts {formatIst(r.tournaments?.starts_at)}
                  </p>
                </div>
                {r.tournaments && (
                  <Link href={`/tournaments/${r.tournaments.slug}`} className="btn-secondary px-4 py-2 text-xs">View</Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>
    </main>
  );
}