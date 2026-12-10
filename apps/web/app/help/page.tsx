import Link from 'next/link';
import { PageHeader, Section, Steps } from '@/components/ui';

const GUIDES = [
  {
    id: 'solo',
    title: 'Register for a solo tournament',
    steps: [
      { title: 'Sign in', text: 'Use the account you verified with your email address.' },
      { title: 'Open the tournament', text: 'Read the rules, scoring, match schedule, and the registration deadline.' },
      { title: 'Register', text: 'Press Register for free. Your entry is confirmed straight away while slots are open.' },
      { title: 'Watch for room details', text: 'Room ID and password appear on your match page during the published window only.' },
    ],
  },
  {
    id: 'team',
    title: 'Register a duo or squad',
    steps: [
      { title: 'Create or join a team', text: 'The team leader creates the team on the Teams page, then invites players by username.' },
      { title: 'Check every UID', text: 'Each player needs a Free Fire UID on their profile. A missing UID blocks registration.' },
      { title: 'Register from the leader account', text: 'Open the tournament, choose Register a team, and select exactly the number of players required.' },
      { title: 'Confirm your roster', text: 'Your registration appears under My tournaments. Check it before the registration deadline.' },
    ],
  },
  {
    id: 'results',
    title: 'Find results and standings',
    steps: [
      { title: 'Open the tournament results', text: 'Use the Standings link on the tournament page after the first match is published.' },
      { title: 'Read the tiebreakers', text: 'Ties are broken by total points, then wins, then kills, as published in the rules.' },
      { title: 'Check the leaderboard', text: 'The global leaderboard shows player kill leaders and team points for all time, 30 days, or 7 days.' },
    ],
  },
  {
    id: 'dispute',
    title: 'Dispute a result',
    steps: [
      { title: 'Open the match page', text: 'Go to My tournaments, open the tournament, then the match.' },
      { title: 'File a dispute', text: 'Describe the problem clearly and add a link to screenshots or a recording if you have one.' },
      { title: 'Wait for a decision', text: 'An organizer reviews the match record and evidence. You will receive a notification with the outcome.' },
    ],
  },
  {
    id: 'safety',
    title: 'Keep your account safe',
    steps: [
      { title: 'Never share your password', text: 'Staff will never ask for your password or one-time codes, by email, chat, or phone.' },
      { title: 'Use a unique password', text: 'Use a password you do not use anywhere else. You can reset it from the sign-in page.' },
      { title: 'Report anything suspicious', text: 'If you see unusual activity or someone impersonating BOOYAH LEAGUE, contact support immediately.' },
    ],
  },
];

export default function HelpPage() {
  return (
    <main className="mx-auto max-w-4xl space-y-14 px-6 py-12">
      <PageHeader
        eyebrow="Help center"
        title="How can we help?"
        description="Step-by-step guides for registering, teams, room details, results, and account safety."
        actions={<Link href="/faq" className="btn-secondary px-4 py-2 text-xs">Read the FAQ</Link>}
      />

      <nav className="glass flex flex-wrap gap-3 p-5 text-sm">
        {GUIDES.map((g) => (
          <a key={g.id} href={`#${g.id}`} className="rounded-full border border-border px-4 py-1.5 text-muted transition hover:border-brand-orange hover:text-text">
            {g.title}
          </a>
        ))}
      </nav>

      {GUIDES.map((guide) => (
        <Section key={guide.id} title={guide.title}>
          <div id={guide.id} className="scroll-mt-28">
            <Steps items={guide.steps} />
          </div>
        </Section>
      ))}

      <section className="glass space-y-3 p-6 text-sm text-muted">
        <h2 className="font-display text-base font-bold uppercase text-text">Still need help?</h2>
        <p>
          Read the <Link href="/rules" className="text-brand-orange hover:underline">rules</Link>, check the{' '}
          <Link href="/faq" className="text-brand-orange hover:underline">FAQ</Link>, or contact support from the{' '}
          <Link href="/contact" className="text-brand-orange hover:underline">contact page</Link>.
        </p>
      </section>
    </main>
  );
}