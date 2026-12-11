import Link from 'next/link';
import { GAME_LABELS } from '@booyah/shared';
import { PageHeader, Section } from '@/components/ui';
import { PushToggle } from '@/components/PushToggle';
import { InstallButton } from '@/components/InstallButton';
import { requireProfile } from '@/lib/auth/session';
import { signOut } from '@/lib/auth/actions';
import { supportEmail } from '@/lib/config';
import { createClient } from '@/lib/supabase/server';

export default async function SettingsPage() {
  const profile = await requireProfile();
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const rows: { label: string; value: string }[] = [
    { label: 'Email', value: user?.email ?? 'Not available' },
    { label: 'Username', value: `@${profile.username}` },
    { label: 'Preferred game', value: GAME_LABELS[profile.preferred_game] },
    { label: 'Free Fire UID', value: profile.ff_uid ? 'Added' : 'Not added' },
    { label: 'Role', value: profile.role.replace('_', ' ') },
  ];

  const links = [
    { href: '/profile', label: 'Edit profile', text: 'Name, username, UID, and in-game name.' },
    { href: '/forgot-password', label: 'Change password', text: 'We send a reset link to your email.' },
    { href: '/notifications', label: 'Notifications', text: 'Room details, results, and announcements.' },
    { href: '/contact', label: 'Privacy requests', text: 'Ask for a copy of your data or account deletion.' },
  ];

  return (
    <main className="mx-auto max-w-3xl space-y-10 px-6 py-12">
      <PageHeader eyebrow="Account" title="Settings" description="Your account details and privacy controls." />

      <Section title="Account">
        <div className="glass divide-y divide-border text-sm">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-4 p-5">
              <span className="text-muted">{r.label}</span>
              <span className="font-medium">{r.value}</span>
            </div>
          ))}
        </div>
      </Section>

      <PushToggle />
      <InstallButton />
      <Section title="Manage">
        <div className="grid gap-4 sm:grid-cols-2">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="glass-hover block p-5">
              <p className="font-display text-sm font-bold uppercase">{l.label}</p>
              <p className="mt-2 text-sm text-muted">{l.text}</p>
            </Link>
          ))}
        </div>
      </Section>

      <Section title="Important">
        <div className="glass space-y-3 p-6 text-sm text-muted">
          <p>BOOYAH LEAGUE offers free tournaments. It does not offer paid entry, wallets, or withdrawals.</p>
          <p>
            Read our <Link href="/privacy" className="text-brand-orange hover:underline">privacy policy</Link> and{' '}
            <Link href="/terms" className="text-brand-orange hover:underline">terms</Link>.
          </p>
          {supportEmail() && <p>Support: {supportEmail()}</p>}
        </div>
      </Section>

      <form action={signOut}>
        <button className="btn-secondary w-full" type="submit">Sign out</button>
      </form>
    </main>
  );
}