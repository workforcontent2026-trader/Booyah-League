import { TOURNAMENT_LABELS } from '@booyah/shared';

export type BadgeKind = keyof typeof TOURNAMENT_LABELS;

const STYLES: Record<BadgeKind, string> = {
  freeEntry: 'border-status-freeEntry text-status-freeEntry',
  paidEntry: 'border-brand-purple text-brand-purple',
  upcoming: 'border-border text-text',
  registrationOpen: 'border-status-registrationOpen text-status-registrationOpen',
  registrationClosed: 'border-status-registrationClosed text-status-registrationClosed',
  live: 'border-status-live text-status-live animate-pulse',
  completed: 'border-status-completed text-status-completed',
  draft: 'border-border text-muted',
  cancelled: 'border-status-live/50 text-muted line-through',
};

export function StatusBadge({ kind }: { kind: BadgeKind }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 font-display text-[11px] font-semibold tracking-widest ${STYLES[kind]}`}
    >
      {TOURNAMENT_LABELS[kind]}
    </span>
  );
}

/** Maps a tournament's database status to the badge shown to players. */
export function badgeKindFor(status: string): BadgeKind {
  switch (status) {
    case 'published':
      return 'upcoming';
    case 'registration_open':
      return 'registrationOpen';
    case 'registration_closed':
      return 'registrationClosed';
    case 'live':
      return 'live';
    case 'completed':
      return 'completed';
    case 'cancelled':
      return 'cancelled';
    default:
      return 'draft';
  }
}
