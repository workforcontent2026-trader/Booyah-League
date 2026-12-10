import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireProfile } from '@/lib/auth/session';
import { decryptSecret } from '@/lib/security/room-crypto';
import { formatIst } from '@/lib/format';
import { Notice } from '@/components/Notice';
import { createClient } from '@/lib/supabase/server';
import { param, type SearchParams } from '@/lib/params';

export const dynamic = 'force-dynamic';

export default async function MatchPage({ params, searchParams }: { params: { id: string }; searchParams: SearchParams }) {
  await requireProfile();
  const supabase = createClient();
  const { data: m } = await supabase
    .from('matches')
    .select('id, round_number, match_number, scheduled_at, status, tournaments(title, slug)')
    .eq('id', params.id)
    .maybeSingle();
  if (!m) notFound();
  const tournament = (m as unknown as { tournaments: { title: string; slug: string } | null }).tournaments;

  let roomBlock: React.ReactNode;
  const { data: roomRows, error: roomError } = await supabase.rpc('get_room_credentials', { p_match: m.id });
  if (roomError) {
    roomBlock = <p className="text-sm text-muted">{roomError.message}</p>;
  } else {
    const room = (roomRows as { room_id: string; room_password_ciphertext: string; reveal_at: string; expires_at: string }[] | null)?.[0];
    if (!room) {
      roomBlock = <p className="text-sm text-muted">Room details have not been posted yet.</p>;
    } else {
      let password: string | null = null;
      try {
        password = decryptSecret(room.room_password_ciphertext);
      } catch {
        roomBlock = <p className="text-sm text-status-live">Room details could not be opened. Contact an organizer.</p>;
      }
      if (password !== null) {
        roomBlock = (
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">Room ID</dt>
              <dd className="font-mono text-lg">{room.room_id}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">Password</dt>
              <dd className="font-mono text-lg">{password}</dd>
            </div>
            <p className="text-xs text-muted sm:col-span-2">
              Available until {formatIst(room.expires_at)}. Do not share these details outside your confirmed roster.
            </p>
          </dl>
        );
      }
    }
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-12">
      <Link href={tournament ? `/tournaments/${tournament.slug}` : '/my-tournaments'} className="text-sm text-muted hover:text-text">
        ← {tournament?.title ?? 'Back'}
      </Link>
      <h1 className="font-display text-3xl font-black uppercase">Round {m.round_number}, match {m.match_number}</h1>
      <p className="text-sm text-muted">
        Scheduled {formatIst(m.scheduled_at)} · <span className="uppercase">{m.status}</span>
      </p>
      <Notice message={param(searchParams, 'message')} error={param(searchParams, 'error')} />

      <section className="glass space-y-4 p-6">
        <h2 className="font-display text-sm font-bold uppercase tracking-wider">Room details</h2>
        {roomBlock}
      </section>

      <section className="glass space-y-3 p-6">
        <h2 className="font-display text-sm font-bold uppercase tracking-wider">Results</h2>
        <p className="text-sm text-muted">
          {m.status === 'completed' ? 'Results are published on the tournament standings page.' : 'Results appear after the organizer publishes them.'}
        </p>
        {tournament && (
          <Link href={`/tournaments/${tournament.slug}/results`} className="text-sm text-brand-orange hover:underline">View standings</Link>
        )}
        {m.status === 'completed' && (
          <p className="pt-2 text-sm">
            Disagree with a result?{' '}
            <Link href={`/disputes/new?match=${m.id}`} className="text-brand-orange hover:underline">File a dispute</Link>.
          </p>
        )}
      </section>
    </main>
  );
}
