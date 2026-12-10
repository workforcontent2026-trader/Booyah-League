import Link from 'next/link';
import { getSessionProfile, STAFF_ROLES } from '@/lib/auth/session';
import { signOut } from '@/lib/auth/actions';

export async function SiteHeader() {
  const { user, profile } = await getSessionProfile();
  const isStaff = profile ? STAFF_ROLES.includes(profile.role) : false;
  const link = 'hover:text-text';

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <Link href="/" className="font-display font-black uppercase tracking-wider">
          BOOYAH <span className="text-brand-orange">LEAGUE</span>
        </Link>
        <nav className="flex flex-wrap items-center gap-5 text-sm text-muted">
          <Link href="/tournaments" className={link}>Tournaments</Link>
          <Link href="/leaderboard" className={link}>Leaderboard</Link>
          {user && profile && (
            <>
              <Link href="/teams" className={link}>Teams</Link>
              <Link href="/my-tournaments" className={link}>My tournaments</Link>
              <Link href="/notifications" className={link}>Notifications</Link>
            </>
          )}
          {isStaff && <Link href="/admin" className={link}>Admin</Link>}
          {user ? (
            <>
              <Link href="/dashboard" className={link}>Dashboard</Link>
              <form action={signOut}>
                <button className={link} type="submit">Sign out</button>
              </form>
            </>
          ) : (
            <Link href="/login" className="btn-secondary">Sign in</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
