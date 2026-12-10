import Link from 'next/link';

const LINKS = [
  { href: '/about', label: 'About' },
  { href: '/rules', label: 'Rules' },
  { href: '/fair-play', label: 'Fair play' },
  { href: '/anti-cheating', label: 'Anti-cheating' },
  { href: '/dispute-policy', label: 'Disputes' },
  { href: '/prize-policy', label: 'Prizes' },
  { href: '/refund-policy', label: 'Refunds' },
  { href: '/responsible-gaming', label: 'Player safety' },
  { href: '/faq', label: 'FAQ' },
  { href: '/contact', label: 'Contact' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
];

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border bg-surface/40">
      <div className="mx-auto max-w-6xl space-y-6 px-6 py-10">
        <div>
          <p className="font-display text-sm font-black uppercase tracking-wider">
            BOOYAH <span className="text-brand-orange">LEAGUE</span>
          </p>
          <p className="font-display text-xs tracking-[0.3em] text-muted">PLAY. COMPETE. CONQUER.</p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted" aria-label="Policies and support">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-text">{l.label}</Link>
          ))}
        </nav>
        <p className="text-xs text-muted">
          Free Fire and Free Fire MAX are trademarks of their owners. BOOYAH LEAGUE is an independent esports organizer.
          Competitive play only. No betting or wagering.
        </p>
      </div>
    </footer>
  );
}
