import Link from 'next/link';
import { BarChart3, ShieldCheck, Trophy, Users, type LucideIcon } from 'lucide-react';
import { EmptyState, Section, StatCard, Steps } from '@/components/ui';
import { TournamentCard, type TournamentSummary } from '@/components/TournamentCard';
import { getSessionProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';

interface PlatformStats {
  players?: number;
  tournaments?: number;
  matches_completed?: number;
  registrations?: number;
}

const HOW_IT_WORKS = [
  { title: 'Create a free account', text: 'Sign up with your email and verify it from the link we send you.' },
  { title: 'Add your Free Fire UID', text: 'Your UID confirms your entry and prevents duplicate registrations.' },
  { title: 'Register for a tournament', text: 'Join solo, or register a duo or squad as a team leader.' },
  { title: 'Play, then check results', text: 'Room details appear on your match page. Standings update when results are published.' },
];

const QUICK_LINKS = [
  { href: '/register', label: 'Create your account' },
  { href: '/profile', label: 'Add your Free Fire UID' },
  { href: '/tournaments', label: 'Browse open tournaments' },
  { href: '/rules', label: 'Read the rules' },
  { href: '/help', label: 'Visit the help center' },
];

const FEATURES: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: ShieldCheck, title: 'Fair by design', text: 'Published rules, duplicate-entry checks, and a fair-play policy that applies to everyone.' },
  { icon: BarChart3, title: 'Transparent scoring', text: 'Placement and kill points are published in advance, and every result is logged.' },
  { icon: Users, title: 'Teams and squads', text: 'Create a team, invite your squad, and manage your roster in one place.' },
  { icon: Trophy, title: 'Real rankings', text: 'Tournament standings, player kill leaders, and team points, updated after every match.' },
];

export default async function HomePage() {
  const supabase = createClient();
  const { user } = await getSessionProfile();

  const [{ data: statsData }, { data: featuredData }] = await Promise.all([
    supabase.rpc('platform_stats'),
    supabase
      .from('tournaments')
      .select('id, slug, title, banner_url, game_version, game_mode, max_entrants, registration_deadline, starts_at, status')
      .in('status', ['published', 'registration_open'])
      .order('starts_at', { ascending: true })
      .limit(3),
  ]);

  const stats = (statsData ?? {}) as PlatformStats;
  const featured = (featuredData ?? []) as TournamentSummary[];
  const fmt = (n?: number) => (typeof n === 'number' ? n.toLocaleString('en-IN') : '—');
  const primaryHref = user ? '/tournaments' : '/register';
  const glowBg =
    'pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(255,106,19,0.22),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgba(139,61,255,0.18),transparent_55%)]';

  return (
    <main className="pb-8">
      <section className="relative overflow-hidden">
        <div aria-hidden className={glowBg} />
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-20 md:grid-cols-[1.25fr_1fr] md:items-center md:py-28">
          <div className="rise space-y-7">
            <p className="eyebrow">Free Fire · Free Fire MAX · Solo · Duo · Squad</p>
            <h1 className="font-display text-4xl font-black uppercase leading-[1.05] tracking-tight md:text-6xl">
              Play. Compete. <span className="text-brand-orange">Conquer.</span>
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted">
              Join free, competitive Free Fire tournaments with published rules, transparent scoring, and results you can check.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href={primaryHref} className="btn-primary">
                {user ? 'Browse tournaments' : 'Register free'}
              </Link>
              <Link href="/getting-started" className="btn-secondary">How it works</Link>
            </div>
            <p className="text-xs uppercase tracking-widest text-muted">
              Free entry · Published rules · Verified results · No betting or wagering
            </p>
          </div>

          <div className="rise glass space-y-5 p-6 md:p-8">
            <p className="font-display text-sm font-bold uppercase tracking-wider">Quick start</p>
            <ul className="space-y-3">
              {QUICK_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="flex items-center justify-between rounded-button border border-border px-4 py-3 text-sm transition hover:border-brand-orange hover:text-brand-orange">
                    {l.label}
                    <span aria-hidden>→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-24 px-6">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Registered players" value={fmt(stats.players)} />
          <StatCard label="Tournaments hosted" value={fmt(stats.tournaments)} />
          <StatCard label="Matches completed" value={fmt(stats.matches_completed)} />
          <StatCard label="Confirmed entries" value={fmt(stats.registrations)} />
        </section>

        <Section title="Upcoming tournaments" action={{ href: '/tournaments', label: 'View all' }}>
          {featured.length === 0 ? (
            <EmptyState
              title="No open tournaments right now"
              description="New tournaments are announced on the tournaments page. Create your account now so you are ready when registration opens."
              action={{ href: user ? '/tournaments' : '/register', label: user ? 'Browse tournaments' : 'Create free account' }}
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((t) => (
                <TournamentCard key={t.id} t={t} />
              ))}
            </div>
          )}
        </Section>

        <Section title="Why BOOYAH LEAGUE">
          <div className="grid gap-6 sm:grid-cols-2">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="glass-hover p-6">
                <Icon className="h-6 w-6 text-brand-orange" aria-hidden />
                <h3 className="mt-4 font-display text-base font-bold uppercase">{title}</h3>
                <p className="mt-2 text-sm text-muted">{text}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="How to join" action={{ href: '/getting-started', label: 'Full guide' }}>
          <Steps items={HOW_IT_WORKS} />
        </Section>

        <section className="glass relative overflow-hidden p-10 text-center md:p-14">
          <div aria-hidden className={glowBg} />
          <h2 className="font-display text-3xl font-black uppercase">Ready to compete?</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted">
            Create your account, add your UID, and register for your first tournament.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href={primaryHref} className="btn-primary">
              {user ? 'Browse tournaments' : 'Create free account'}
            </Link>
            <Link href="/help" className="btn-secondary">Help center</Link>
          </div>
        </section>
      </div>
    </main>
  );
}