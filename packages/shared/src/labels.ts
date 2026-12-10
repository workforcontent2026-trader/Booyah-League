/** User-facing labels. Keep wording consistent across web and mobile. */
export const TOURNAMENT_LABELS = {
  freeEntry: 'FREE ENTRY',
  paidEntry: 'PAID ENTRY',
  upcoming: 'UPCOMING',
  registrationOpen: 'REGISTRATION OPEN',
  registrationClosed: 'REGISTRATION CLOSED',
  live: 'LIVE',
  completed: 'COMPLETED',
  draft: 'DRAFT',
  cancelled: 'CANCELLED',
} as const;

export const GAME_LABELS = {
  free_fire: 'Free Fire',
  free_fire_max: 'Free Fire MAX',
} as const;

export const MODE_LABELS = {
  solo: 'Solo',
  duo: 'Duo',
  squad: 'Squad',
} as const;

export const FORMAT_LABELS = {
  single_match: 'Single match',
  multi_round: 'Multiple rounds',
  league: 'League',
  knockout: 'Knockout',
  custom: 'Custom',
} as const;
