import Link from 'next/link';
import { GAME_LABELS } from '@booyah/shared';
import { requireProfile, STAFF_ROLES } from '@/lib/auth/session';
import { signOut } from '@/lib/auth/actions';
import { param, type SearchParams } from '@/lib/params';

const ROLE_LABELS = {
  player: 'Player',
  moderator: 'Moderator',
  admin: 'Admin',
  super_admin: 'Super admin',
} as const;

export default async function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  const profile = await requireProfile();
  const isStaff = STAFF_ROLES.includes(profile.role);
  const message = param(searchParams, 'message');

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-6 py-12">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-display text-xs tracking-[0.3em] text-muted">PLAYER DASHBOARD</p>
          <h1 className="font-display text-3xl font-black uppercase">Welcome, {profile.full_name}</h1>
          <p className="text-muted">@{profile.username}</p>
        </div>
        <form action={signOut}>
          <button className="btn-secondary" type="submit">
            Sign out
          </button>
        </form>
      </header>

      {message && (
        <p role="status" className="rounded-button border border-status-freeEntry/40 bg-status-freeEntry/10 px-4 py-3 text-sm">
          {message}
        </p>
      )}

      <section className="grid gap-4 md:grid-cols-2">
        <div className="glass space-y-3 p-6">
          <h2 className="font-display text-lg font-bold uppercase">Your game profile</h2>
          <p className="text-sm">Game: {GAME_LABELS[profile.preferred_game]}</p>
          <p className="text-sm">In-game name: {profile.ff_ign ?? 'Not added yet'}</p>
          <p className="text-sm">
            Free Fire UID:{' '}
            {profile.ff_uid ? 'Added' : 'Not added yet. Add it to register for tournaments.'}
          </p>
          <Link href="/profile" className="btn-primary mt-2">
            Edit profile
          </Link>
        </div>

        <div className="glass space-y-3 p-6">
          <h2 className="font-display text-lg font-bold uppercase">Account</h2>
          <p className="text-sm">Role: {ROLE_LABELS[profile.role]}</p>
          <p className="text-sm text-muted">
            Tournaments, teams and notifications will appear here in later phases.
          </p>
          {isStaff && (
            <Link href="/admin" className="btn-secondary mt-2">
              Open admin
            </Link>
          )}
        </div>
      </section>
    </main>
  );
}
