import Link from 'next/link';
import { StatusBadge } from '@/components/StatusBadge';

export default function HomePage() {
  return (
    <main className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(255,106,19,0.25),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgba(139,61,255,0.2),transparent_50%)]"
      />
      <section className="mx-auto flex min-h-[80vh] max-w-6xl flex-col items-center justify-center gap-8 px-6 py-24 text-center">
        <img src="/logo.svg" alt="" className="h-16 w-16" />
        <h1 className="font-display text-4xl font-black uppercase tracking-tight md:text-7xl">
          BOOYAH <span className="text-brand-orange">LEAGUE</span>
        </h1>
        <p className="font-display text-sm tracking-[0.35em] text-muted md:text-base">
          PLAY. COMPETE. CONQUER.
        </p>
        <p className="max-w-2xl text-muted">
          Free Fire and Free Fire MAX esports tournaments for solo, duo and squad players. Transparent
          scoring, published rules and fair competition.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/register" className="btn-primary">
            Register now
          </Link>
          <Link href="/tournaments" className="btn-secondary">
            Explore tournaments
          </Link>
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-4">
          <StatusBadge kind="freeEntry" />
          <StatusBadge kind="registrationOpen" />
          <StatusBadge kind="live" />
          <StatusBadge kind="completed" />
        </div>
      </section>
    </main>
  );
}
