import type { Metadata } from 'next';
import { supportEmail } from '@/lib/config';

export const metadata: Metadata = { title: 'Contact | BOOYAH LEAGUE' };

export default function ContactPage() {
  const email = supportEmail();
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-6 py-12">
      <h1 className="font-display text-3xl font-black uppercase">Contact and support</h1>
      <div className="glass space-y-4 p-6">
        <p className="text-muted">
          Questions about tournaments, registration, results, disputes, privacy requests, or account security.
        </p>
        {email ? (
          <a href={`mailto:${email}`} className="btn-primary">Email support</a>
        ) : (
          <p className="text-sm text-muted">The support email address will be published here before launch.</p>
        )}
        <p className="text-sm text-muted">
          For disputes, use the dispute button on the match page so the report includes the match record. For account
          security, never send your password or one-time codes to anyone, including us.
        </p>
      </div>
    </main>
  );
}
