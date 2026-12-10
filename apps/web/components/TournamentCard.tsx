import Link from 'next/link';
import { GAME_LABELS, MODE_LABELS } from '@booyah/shared';
import { formatIst } from '@/lib/format';
import { StatusBadge, badgeKindFor } from './StatusBadge';

export interface TournamentSummary {
  id: string;
  slug: string;
  title: string;
  banner_url: string | null;
  game_version: keyof typeof GAME_LABELS;
  game_mode: keyof typeof MODE_LABELS;
  max_entrants: number;
  registration_deadline: string;
  starts_at: string;
  status: string;
}

export function TournamentCard({ t }: { t: TournamentSummary }) {
  return (
    <Link href={`/tournaments/${t.slug}`} className="glass block overflow-hidden transition hover:shadow-glow">
      <div className="relative h-36 w-full bg-[linear-gradient(135deg,rgba(255,106,19,0.5),rgba(139,61,255,0.5))]">
        {t.banner_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={t.banner_url} alt="" className="h-full w-full object-cover" />
        )}
      </div>
      <div className="space-y-3 p-5">
        <div className="flex flex-wrap gap-2">
          <StatusBadge kind="freeEntry" />
          <StatusBadge kind={badgeKindFor(t.status)} />
        </div>
        <h3 className="font-display text-lg font-bold uppercase leading-tight">{t.title}</h3>
        <p className="text-sm text-muted">
          {GAME_LABELS[t.game_version]} · {MODE_LABELS[t.game_mode]} · {t.max_entrants} slots
        </p>
        <p className="text-sm text-muted">Starts {formatIst(t.starts_at)}</p>
        <p className="text-xs text-muted">Registration closes {formatIst(t.registration_deadline)}</p>
      </div>
    </Link>
  );
}
