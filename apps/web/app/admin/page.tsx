import Link from 'next/link';
import { PageHeader, Section, StatCard } from '@/components/ui';
import { Notice } from '@/components/Notice';
import { requireStaff } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { param, type SearchParams } from '@/lib/params';

const TOOLS = [
  { href: '/admin/tournaments', label: 'Tournaments', text: 'Create, publish, schedule matches, and enter results.' },
  { href: '/admin/users', label: 'Users', text: 'Search players, change account status, and manage roles.' },
  { href: '/admin/disputes', label: 'Disputes', text: 'Review result complaints and record decisions.' },
  { href: '/admin/announcements', label: 'Announcements', text: 'Publish news to every active player.' },
  { href: '/admin/logs', label: 'Activity log', text: 'Every admin action, with who, what, and why.' },
  { href: '/admin/settings', label: 'Settings', text: 'Feature flags, scoring defaults, and configuration status.' },
];

export default async function AdminPage({ searchParams }: { searchParams: SearchParams }) {
  const profile = await requireStaff();
  const supabase = createClient();
  const { data } = await supabase.rpc('admin_dashboard_stats');
  const s = (data ?? {}) as Record<string, number>;
  const v = (key: string) => (typeof s[key] === 'number' ? s[key].toLocaleString('en-IN') : '—');

  return (
    <main className="mx-auto max-w-6xl space-y-14 px-6 py-12">
      <PageHeader
        eyebrow="Admin"
        title="Control room"
        description={`Signed in as ${profile.username} (${profile.role.replace('_', ' ')}).`}
      />
      <Notice message={param(searchParams, 'message')} error={param(searchParams, 'error')} />

      <Section title="Players">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total users" value={v('users_total')} />
          <StatCard label="Active users" value={v('users_active')} />
          <StatCard label="Suspended or banned" value={v('users_suspended')} />
          <StatCard label="Open disputes" value={v('disputes_open')} />
        </div>
      </Section>

      <Section title="Tournaments">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total tournaments" value={v('tournaments_total')} />
          <StatCard label="Upcoming" value={v('tournaments_upcoming')} />
          <StatCard label="Live" value={v('tournaments_live')} />
          <StatCard label="Completed" value={v('tournaments_completed')} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard label="Confirmed registrations" value={v('registrations_confirmed')} />
          <StatCard label="Matches completed" value={v('matches_completed')} />
        </div>
      </Section>

      <Section title="Tools">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((tool) => (
            <Link key={tool.href} href={tool.href} className="glass-hover block p-5">
              <p className="font-display text-sm font-bold uppercase">{tool.label}</p>
              <p className="mt-2 text-sm text-muted">{tool.text}</p>
            </Link>
          ))}
        </div>
      </Section>
    </main>
  );
}