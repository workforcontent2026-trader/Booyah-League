import Link from 'next/link';
import { CheckCircle2, Circle } from 'lucide-react';
import { PageHeader, ProgressBar, Section } from '@/components/ui';
import { getSessionProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';

export default async function GettingStartedPage() {
  const { user, profile } = await getSessionProfile();

  let teamCount = 0;
  let registrationCount = 0;
  if (user && profile) {
    const supabase = createClient();
    const [{ count: teams }, { count: regs }] = await Promise.all([
      supabase.from('team_members').select('team_id', { count: 'exact', head: true }).eq('user_id', profile.id),
      supabase.from('registrations').select('id', { count: 'exact', head: true }).eq('registered_by', profile.id),
    ]);
    teamCount = teams ?? 0;
    registrationCount = regs ?? 0;
  }

  const steps = [
    {
      done: !!user,
      title: 'Create your account',
      text: 'Sign up with your email, then open the verification link we send you.',
      href: '/register',
      cta: 'Create account',
    },
    {
      done: !!profile,
      title: 'Complete your profile',
      text: 'Add your full name, username, and date of birth.',
      href: user && !profile ? '/onboarding' : '/profile',
      cta: 'Complete profile',
    },
    {
      done: !!profile?.ff_uid,
      title: 'Add your Free Fire UID',
      text: 'Required to register. Digits only. Your UID is never shown publicly.',
      href: '/profile',
      cta: 'Add UID',
    },
    {
      done: !!profile?.ff_ign,
      title: 'Add your in-game name',
      text: 'Shown on tournament standings so organizers and players recognize you.',
      href: '/profile',
      cta: 'Add name',
    },
    {
      done: teamCount > 0,
      title: 'Join or create a team',
      text: 'Only needed for duo and squad tournaments. Solo players can skip this step.',
      href: '/teams',
      cta: 'Go to teams',
    },
    {
      done: registrationCount > 0,
      title: 'Register for a tournament',
      text: 'Open a tournament, read its rules, scoring, and schedule, then register.',
      href: '/tournaments',
      cta: 'Browse tournaments',
    },
  ];

  const completed = steps.filter((s) => s.done).length;
  const percent = Math.round((completed / steps.length) * 100);

  return (
    <main className="mx-auto max-w-4xl space-y-12 px-6 py-12">
      <PageHeader
        eyebrow="Getting started"
        title="Your setup checklist"
        description="Work through these steps once. Each one unlocks the next part of BOOYAH LEAGUE."
      />

      <section className="glass space-y-4 p-6">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">
            {user ? `${completed} of ${steps.length} steps complete` : 'Create an account to start your checklist'}
          </span>
          <span className="font-display font-bold text-brand-orange">{percent}%</span>
        </div>
        <ProgressBar percent={percent} />
      </section>

      <Section title="Steps">
        <ol className="space-y-4">
          {steps.map((step, i) => (
            <li key={step.title} className="glass flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex gap-4">
                {step.done ? (
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-status-freeEntry" aria-label="Done" />
                ) : (
                  <Circle className="mt-0.5 h-6 w-6 shrink-0 text-muted" aria-label="Not done" />
                )}
                <div className="space-y-1">
                  <p className={`font-medium ${step.done ? 'text-muted line-through' : ''}`}>
                    {i + 1}. {step.title}
                  </p>
                  <p className="text-sm text-muted">{step.text}</p>
                </div>
              </div>
              {!step.done && (
                <Link href={step.href} className="btn-secondary shrink-0 px-4 py-2 text-xs">
                  {step.cta}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Then, before match day">
        <div className="glass space-y-3 p-6 text-sm text-muted">
          <p>Read the <Link href="/rules" className="text-brand-orange hover:underline">rules</Link> and the <Link href="/fair-play" className="text-brand-orange hover:underline">fair play policy</Link>.</p>
          <p>Check your <Link href="/my-tournaments" className="text-brand-orange hover:underline">registrations</Link> and watch for room details on your match page.</p>
          <p>Need help at any point? Visit the <Link href="/help" className="text-brand-orange hover:underline">help center</Link>.</p>
        </div>
      </Section>
    </main>
  );
}