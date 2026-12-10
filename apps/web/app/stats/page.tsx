import Link from 'next/link';
import { PageHeader, Section, StatCard } from '@/components/ui';
import { requireProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';

export default async function StatsPage() {
  await requireProfile();
  const supabase = createClient();
  const { data, error } = await supabase.rpc('my_stats');
  const s = (data ?? {}) as Record<string, number>;
  const v = (key: string) => (typeof s[key] === 'number' ? s[key].toLocaleString('en-IN') : '0');

  return (
    <main className="mx-auto max-w-5xl space-y-10 px-6 py-12">
      <PageHeader
        eyebrow="Your record"
        title="My stats"
        description="Your tournaments, matches, and kills, counted from published results."
        actions={<Link href="/leaderboard" className="btn-secondary px-4 py-2 text-xs">View leaderboard</Link>}
      />
      {error && <p role="alert" className="text-sm text-status-live">Stats could not be loaded. Try again shortly.</p>}

      <Section title="Overview">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label="Tournaments joined" value={v('tournaments_joined')} />
          <StatCard label="Matches played" value={v('matches_played')} />
          <StatCard label="Total kills" value={v('total_kills')} />
          <StatCard label="Match wins" value={v('wins')} />
          <StatCard label="Upcoming matches" value={v('upcoming_matches')} />
        </div>
      </Section>

      <p className="text-sm text-muted">
        Stats update when organizers publish results. Need help reading them? See the{' '}
        <Link href="/help" className="text-brand-orange hover:underline">help center</Link>.
      </p>
    </main>
  );
}