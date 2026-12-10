import Link from 'next/link';
import { getSessionProfile, STAFF_ROLES } from '@/lib/auth/session';
import { signOut } from '@/lib/auth/actions';

export async function SiteHeader() {
  const { user, profile } = await getSessionProfile();
  const isStaff = profile ? STAFF_ROLES.includes(profile.role) : false;

  const links = (
    <>
      <Link href="/tournaments" className="hover:text-text">Tournaments</Link>
      <Link href="/leaderboard" className="hover:text-text">Leaderboard</Link>
      <Link href="/winners" className="hover:text-text">Winners</Link>
      <Link href="/help" className="hover:text-text">Help</Link>
      {user && profile && (
        <>
          <Link href="/teams" className="hover:text-text">Teams</Link>
          <Link href="/my-tournaments" className="hover:text-text">My tournaments</Link>
          <Link href="/notifications" className="hover:text-text">Notifications</Link>
          <Link href="/stats" className="hover:text-text">My stats</Link>
        </>
      )}
      {isStaff && <Link href="/admin" className="text-brand-orange hover:text-text">Admin</Link>}
    </>
  );

  const account = user ? (
    <div className="flex items-center gap-4">
      <Link href="/dashboard" className="btn-secondary px-4 py-2 text-xs">Dashboard</Link>
      <form action={signOut}>
        <button type="submit" className="text-sm text-muted hover:text-text">Sign out</button>
      </form>
    </div>
  ) : (
    <div className="flex items-center gap-4">
      <Link href="/login" className="text-sm text-muted hover:text-text">Sign in</Link>
      <Link href="/register" className="btn-primary px-4 py-2 text-xs">Join free</Link>
    </div>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
        <Link href="/" className="font-display text-sm font-black uppercase tracking-wider">
          BOOYAH <span className="text-brand-orange">LEAGUE</span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm text-muted md:flex">{links}</nav>
        <div className="hidden md:block">{account}</div>

        <details className="group md:hidden">
          <summary className="btn-secondary cursor-pointer list-none px-4 py-2 text-xs">Menu</summary>
          <div className="absolute inset-x-0 top-full z-40 border-b border-border bg-background/95 px-6 py-6 backdrop-blur-xl">
            <nav className="flex flex-col gap-4 text-sm text-muted">{links}</nav>
            <div className="mt-6">{account}</div>
          </div>
        </details>
      </div>
    </header>
  );
}